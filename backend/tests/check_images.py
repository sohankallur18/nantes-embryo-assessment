from PIL import Image
import numpy as np
import glob
from pathlib import Path

files = glob.glob("../research_assets/explainability/icm_te_gradcam/*/*/*.png")
print(f"Found {len(files)} research explainability images:")
for f in files:
    img = Image.open(f)
    arr = np.array(img)
    print(f"  {Path(f).parent.name}/{Path(f).name}: shape={arr.shape}, min={arr.min()}, max={arr.max()}, mean={arr.mean():.2f}")
