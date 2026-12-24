# 09 — Security, ZIP Hardening & Safety Controls

## 1. Overview

Because the system allows users to upload binary ZIP archives for server-side extraction and execution, comprehensive defensive controls are implemented to protect against archive-based exploits and resource exhaustion.

---

## 2. Archive Security Controls (`zip_processor.py`)

### 2.1 Zip Slip & Path Traversal Prevention
Malicious ZIP files can contain relative path components (`../` or `..\`) designed to overwrite system binaries or configuration files upon extraction.
- Every archive member path is normalized using `PurePosixPath`.
- Extraction rejects members with absolute paths or `..` path segments.
- The destination path is resolved strictly:
  ```python
  target_path = (destination / Path(*rel_path.parts)).resolve()
  if target_path != destination and destination not in target_path.parents:
      raise ValueError(f"Target outside extraction directory: {member.filename}")
  ```

### 2.2 Symbolic Link Rejection
ZIP archives can contain UNIX symlink attributes that point to sensitive operating system paths (e.g. `/etc/passwd` or Windows SAM).
- Symlink external attributes are checked and rejected:
  ```python
  unix_mode = member.external_attr >> 16
  if stat.S_ISLNK(unix_mode):
      raise ValueError(f"Symlink rejected: {member.filename}")
  ```

### 2.3 Zip Bomb & Decompression Limits
Archive bombs contain high-ratio compression streams designed to consume all server disk space or memory.
- Total archive entry count is strictly capped at **21,000 entries** (`MAX_ZIP_ARCHIVE_ENTRIES`).
- Total declared uncompressed size is capped at **4 GiB** (`MAX_ZIP_UNCOMPRESSED_BYTES`).
- Supported image count is limited to **20,000 files**.
- Cumulative uncompressed bytes are verified during streaming extraction.

### 2.4 Duplicate Target Protection
Archives containing duplicate filenames pointing to the same destination are rejected to prevent race conditions during extraction.

---

## 3. Safe AI Attribution Controls

During Grad-CAM generation:
- No weights are updated; the optimizer is not called.
- Gradients are calculated only on temporary activation leaves.
- The spatial encoder's `freeze_backbone` state is restored immediately via context manager `_temporarily_enable_dinov3_attribution`.
- PyTorch CUDA cache is freed after occlusion batches.

---

## 4. Input Sanitization & Path Escaping

All user-supplied filenames and analysis identifiers pass through `sanitize_name()`:
```python
re.sub(r"[^A-Za-z0-9_-]+", "_", str(value)).strip("_")
```
This guarantees that file paths on the server filesystem remain strictly within the designated storage folders.
