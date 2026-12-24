/* Films and music in parts, so that iPhones play them and every browser can jump inside: see _lib/parts.js. */
import { inParts } from "../../_lib/parts.js";

export const onRequestGet = inParts;
export const onRequestHead = inParts;
