// With PL_ADDRESS set after the workflow build:
// pnpm --dir workflow exec vitest run --config golden/vitest.config.mts
import { ML, awaitStableState, tplTest } from "@platforma-sdk/test";
import { strictEqual } from "node:assert";

const axis = (name: string, label: string) => ({
  name,
  type: "String",
  domain: {},
  annotations: { "pl7.app/label": label },
});
const sample = axis("pl7.app/sampleId", "sampleId");
const key = axis("pl7.app/vdj/clonotypeKey", "clonotypeKey");
const spec = (name: string, type: string, twoAxes = false) => ({
  kind: "PColumn",
  name,
  valueType: type,
  axesSpec: twoAxes ? [sample, key] : [key],
  domain: {},
  annotations: { "pl7.app/label": name },
});

tplTest("input and combined TSV exports", { timeout: 300000 }, async ({ helper, driverKit }) => {
  // Captured from the original builders in 8d25bce, including missing fields.
  const expected: Record<string, string[]> = {
    plain: [
      "clonotypeKey\tsampleId\tlabel\tabundance",
      "a\ts1\tfirst\t1",
      "b\ts1\tsecond\t2",
      "b\ts2\tsecond\t3",
      'c\ts2\t""\t4',
    ],
    filtered: [
      "sampleId\tclonotypeKey\tabundance\tlabel",
      "s1\tb\t2\tsecond",
      "s2\tb\t3\tsecond",
      "s2\tc\t4\t",
    ],
    combined: [
      "sampleId\tclonotypeKey\tabundance\tscore",
      "s1\ta\t1\t",
      "s1\tb\t2\t20",
      "s2\tb\t3\t",
      "s2\tc\t4\t",
      "s2\td\t\t50",
    ],
  };
  const outputs = Object.keys(expected);
  const result = await helper.renderTemplate(
    false,
    { type: "from-file", path: "dist/tengo/tpl/test.exports.test.plj.gz" },
    outputs,
    (tx) => {
      const column = (keyLength: number, data: Record<string, number | string>) => {
        const ref = tx.createStruct(
          { name: "PColumnData/Json", version: "1" },
          JSON.stringify({ keyLength, data }),
        );
        tx.lockInputs(ref);
        return ref;
      };
      return {
        specs: tx.createValue(
          ML.Pl.JsonObject,
          JSON.stringify({
            abundance: spec("abundance", "Int", true),
            label: spec("label", "String"),
            subset: spec("subset", "Int"),
            score: spec("score", "Int", true),
          }),
        ),
        abundance: column(2, {
          '["s1","a"]': 1,
          '["s1","b"]': 2,
          '["s2","b"]': 3,
          '["s2","c"]': 4,
        }),
        label: column(1, { '["a"]': "first", '["b"]': "second" }),
        subset: column(1, { '["b"]': 1, '["c"]': 1, '["d"]': 1 }),
        score: column(2, { '["s1","b"]': 20, '["s2","d"]': 50 }),
      };
    },
  );
  for (const output of outputs) {
    const handle = await awaitStableState(
      result.computeOutput(output, (a, ctx) =>
        a ? driverKit.blobDriver.getOnDemandBlob(a.persist(), ctx).handle : undefined,
      ),
      260000,
    );
    const tsv = (await driverKit.blobDriver.getContent(handle!)).toString();
    strictEqual(tsv, expected[output]!.join("\n") + "\n");
  }
});
