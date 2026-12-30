#!/usr/bin/env python3
"""Extract the three Engine Sim recording sets as game-ready MP3 samples."""

from __future__ import annotations

import argparse
import re
import subprocess
from pathlib import Path


SETS = {
    "cheby": ("1969 Chevy Chevelle 545 V8", "chevelle", "engchev"),
    "fard": ("1965 Ford Mustang 289 V8", "mustang", "engmust"),
    "bmv": ("1989 BMW M3 E30 S14B23", "bmw-e30", "enge30"),
}
NAME_RE = re.compile(r"^engs63_(on|off)_(\d+)\.mp4$", re.IGNORECASE)


def run(args: list[str]) -> str:
    result = subprocess.run(args, check=True, capture_output=True, text=True)
    return result.stdout.strip()


def audio_duration(path: Path) -> float:
    value = run([
        "ffprobe", "-v", "error", "-select_streams", "a:0",
        "-show_entries", "stream=duration", "-of", "default=noprint_wrappers=1:nokey=1",
        str(path),
    ])
    duration = float(value)
    if duration <= 1.0:
        raise ValueError(f"Invalid audio duration in {path}: {duration}")
    return duration


def convert(source: Path, destination: Path) -> float:
    duration = audio_duration(source)
    if duration < 5:
        raise ValueError(f"{source} contains only {duration:.3f}s of audio")
    # Keep a continuous five-second take. Center the available lead/tail
    # margin on short takes rather than duplicating recorded engine cycles.
    start = min(0.5, (duration - 5.0) / 2)
    graph = f"[0:a]atrim=start={start:.6f}:duration=5,asetpts=PTS-STARTPTS[a]"
    destination.parent.mkdir(parents=True, exist_ok=True)
    run([
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
        "-i", str(source), "-vn", "-sn", "-dn",
        "-filter_complex", graph, "-map", "[a]", "-ar", "48000", "-ac", "1",
        "-c:a", "libmp3lame", "-b:a", "192k", "-write_xing", "1", "-t", "5",
        str(destination),
    ])
    return duration


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--input-root", type=Path,
        default=Path(r"C:\Users\Patri\out\Engine Recordings"),
        help="Engine Sim's Engine Recordings folder",
    )
    parser.add_argument(
        "--output-root", type=Path,
        default=Path(__file__).resolve().parents[1] / "src" / "audio" / "clips" / "engines",
        help="destination for the game-ready engine clips",
    )
    args = parser.parse_args()

    total = 0
    for car_id, (folder, out_folder, prefix) in SETS.items():
        source_dir = args.input_root / folder
        if not source_dir.is_dir():
            raise FileNotFoundError(f"Missing recording folder for {car_id}: {source_dir}")
        destination_dir = args.output_root / out_folder
        limiter = source_dir / "engs63_limiter.mp4"
        if not limiter.is_file():
            raise FileNotFoundError(f"Missing limiter recording: {limiter}")
        duration = convert(limiter, destination_dir / f"{prefix}_limiter.mp3")
        print(f"{car_id}: limiter ({duration:.3f}s source, five-second cut)")
        total += 1
        clips = sorted(source_dir.glob("engs63_*.mp4"))
        for source in clips:
            match = NAME_RE.match(source.name)
            if not match:
                continue
            kind, rpm = match.groups()
            destination = destination_dir / f"{prefix}_{kind.lower()}_{rpm}.mp3"
            duration = convert(source, destination)
            print(f"{car_id}: {source.name} -> {destination.name} (five-second cut)")
            total += 1
        print(f"{car_id}: wrote {len(list(destination_dir.glob(prefix + '_*.mp3')))} MP3 files")
    print(f"Done: wrote {total} MP3 files to {args.output_root}")


if __name__ == "__main__":
    main()
