---
'@shapeon/core': patch
---

Carousel: under React, a slide that had left the view could stay marked as in view (`data-inview`). The carousel now keeps its own record of the slides its observer sees.
