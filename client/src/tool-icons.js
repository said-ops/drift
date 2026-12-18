import { FileImage, FileText, Image, ImageDown, Pipette, Stamp } from "lucide-react";
import {
  AudioLines,
  Clapperboard,
  FileMusic,
  Minimize2,
  Scaling,
  Scissors,
  Merge,
  Slice,
  ArrowLeftRight,
  Gauge,
} from "lucide-react";

export const toolIcons = {
  image: Image,
  photocompress: ImageDown,
  photoconvert: FileImage,
  watermark: Stamp,
  imagepdf: FileText,
  colorpicker: Pipette,
  cut: Scissors,
  compress: Minimize2,
  resize: Scaling,
  gif: Clapperboard,
  trim: AudioLines,
  extract: FileMusic,
  merge: Merge,
  split: Slice,
  convert: ArrowLeftRight,
  speed: Gauge,
};
