---
"@platforma-open/milaboratories.clonotype-convergence": patch
"@platforma-open/milaboratories.clonotype-convergence.workflow": patch
"@platforma-open/milaboratories.clonotype-convergence.kind": patch
---

The cross-sample aggregation step asks for more memory per clonotype row and is no longer capped at 32 GiB, so large datasets no longer run out of memory there. A step that runs out of memory now retries up to twice, each time with double the memory.
