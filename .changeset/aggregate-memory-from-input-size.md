---
"@platforma-open/milaboratories.clonotype-convergence": patch
"@platforma-open/milaboratories.clonotype-convergence.workflow": patch
"@platforma-open/milaboratories.clonotype-convergence.kind": patch
---

TSV exports now scale memory with input size for the initial join and combined per-sample results. Cross-sample aggregation requests more memory per clonotype row and removes the 32 GiB cap. On supported queues, neighbour and aggregation jobs can retry twice after an out-of-memory failure, doubling memory each time.
