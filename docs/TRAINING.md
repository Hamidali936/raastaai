# Training a real road-damage model (Google Colab)

A standard pretrained YOLO checkpoint (COCO) does **not** know potholes or cracks. You must train or fine-tune on road-damage data. RaastaAI loads whatever weights you place at `backend/weights/best.pt`.

> Licensing: Ultralytics YOLO is AGPL-3.0 (or a paid enterprise licence). RDD2022 has its own licence/citation terms - read them at https://github.com/sekilab/RoadDamageDetector and cite the dataset paper in your submission. Training was **not** performed in this repository; no accuracy figure is claimed anywhere.

## Steps
1. Colab → Runtime → Change runtime type → **T4 GPU**.
2. Get the code and dependencies:
```python
!git clone <your-github-repo-url> raastaai
%cd raastaai/backend
!pip install -r requirements-ml.txt
```
3. Download one RDD2022 country subset (e.g. India or Japan, smaller than the full set) following the dataset page, and unzip it so you have `images/` and `annotations/xmls/`.
4. Convert Pascal-VOC XML to YOLO labels (keeps D00, D10, D20, D40 only):
```python
!python scripts/convert_rdd2022_to_yolo.py --src /content/RDD2022/India/train --dst datasets/rdd2022
```
5. Edit `scripts/rdd2022.yaml` so `path:` points to `datasets/rdd2022` (absolute path is safest on Colab).
6. Train (about 1-3 h on a T4 for 50 epochs on one country; start with `--epochs 5` as a smoke test):
```python
!python scripts/train_yolo.py --data scripts/rdd2022.yaml --epochs 50 --imgsz 640
```
This copies the best checkpoint to `weights/best.pt` and writes **real validation metrics** to `weights/metrics.json` (precision, recall, mAP50, mAP50-95, per-class).
7. Download `weights/best.pt` and `weights/metrics.json` and put them into your local `backend/weights/`.
8. Install ML packages locally (`pip install -r requirements-ml.txt`), restart the backend. The badge in the header and `GET /api/model/metrics` now show **trained model** and the genuine metrics.

## Notes
* Evaluation is on a held-out validation split of the same dataset, not a field trial. Say so when presenting.
* On a laptop CPU inference takes roughly a second or more per image with the nano model; that is fine because analysis runs on the server after sync.
* Model weights are git-ignored (large + licensing). Share them separately.
