"""Recreate the case-sensitive development layout in a new local directory."""
from pathlib import Path
import shutil
import sys

package = Path(__file__).resolve().parents[1]
source = package / "01_Source_Code"
destination = Path(sys.argv[1]).resolve() if len(sys.argv) == 2 else package.parent / "zer0day-run"
if len(sys.argv) > 2 or destination.is_relative_to(package):
    sys.exit("Usage: python Prepare.py [new directory outside ZER0DAY]")
destination.mkdir(parents=True, exist_ok=False)
for path in (source / "Other_Files").iterdir():
    if path.is_dir():
        shutil.copytree(path, destination / path.name)
    else:
        shutil.copyfile(path, destination / path.name)
for folder in ["Backend", "Frontend"]:
    shutil.copytree(source / folder, destination / folder.lower())
shutil.copytree(source / "Database", destination, dirs_exist_ok=True)
print(f"Run from {destination}")
