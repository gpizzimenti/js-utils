/**
 * imageUtils.js — metadati di un'immagine caricata (<img> o new Image()).
 *
 * API pubblica:
 *   getImageMetadata(img, { json })   -> { width, height, orientation, mime, size } | stringa JSON | null
 *   setImageMetadata(img, { target }) -> scrive data-width, data-height, data-orientation, data-mime, data-size
 *                                         e restituisce l'oggetto dei metadati (o null)
 *   clearImageMetadata(el)            -> rimuove i data-* scritti da setImageMetadata
 *   getMimeType(src) / getImageSize(src) / getOrientation(width, height)
 *
 * mime e size: vengono dai data URL (esatti), dalla Resource Timing API (contentType /
 * decodedBodySize) oppure, solo per mime, dall'estensione dell'URL. La Resource Timing espone
 * questi valori solo per risorse same-origin o con header Timing-Allow-Origin; `contentType`
 * è disponibile solo in alcuni browser. Se un valore non è determinabile vale null e il
 * relativo data-* non viene scritto.
 */

const MIME_BY_EXTENSION = {
	jpg: "image/jpeg",
	jpeg: "image/jpeg",
	jpe: "image/jpeg",
	jfif: "image/jpeg",
	png: "image/png",
	apng: "image/apng",
	gif: "image/gif",
	webp: "image/webp",
	avif: "image/avif",
	jxl: "image/jxl",
	svg: "image/svg+xml",
	bmp: "image/bmp",
	ico: "image/x-icon",
	tif: "image/tiff",
	tiff: "image/tiff",
};

const DATASET_KEYS = ["width", "height", "orientation", "mime", "size"];

const DATA_URL_RE = /^data:([^;,]*)((?:;[^;,]*)*),/i;

/** Ultima voce Resource Timing per l'URL indicato, o null. */
const getResourceEntry = (src) => {
	try {
		return performance.getEntriesByName(src, "resource").at(-1) ?? null;
	} catch {
		return null;
	}
};

/** URL effettivamente caricato dall'immagine. */
const getSource = (img) => img?.currentSrc || img?.src || "";

/** "landscape" | "portrait" | "square" */
export function getOrientation(width, height) {
	if (width > height) return "landscape";
	if (height > width) return "portrait";
	return "square";
}

/** MIME type dell'immagine all'URL indicato, o null se non determinabile. */
export function getMimeType(src) {
	if (!src) return null;

	const dataMatch = DATA_URL_RE.exec(src);
	if (dataMatch) return dataMatch[1].toLowerCase() || null;

	const contentType = getResourceEntry(src)?.contentType;
	if (contentType) return contentType.split(";")[0].trim().toLowerCase();

	try {
		const { pathname } = new URL(src, document.baseURI);
		const ext = /\.([a-z0-9]+)$/i.exec(pathname)?.[1]?.toLowerCase();
		return (ext && MIME_BY_EXTENSION[ext]) || null;
	} catch {
		return null;
	}
}

/** Peso dell'immagine in byte, o null se non determinabile. */
export function getImageSize(src) {
	if (!src) return null;

	const dataMatch = DATA_URL_RE.exec(src);
	if (dataMatch) {
		const payload = src.slice(dataMatch[0].length);
		if (/;base64/i.test(dataMatch[2])) {
			const clean = payload.replace(/\s/g, "");
			const padding = clean.endsWith("==") ? 2 : clean.endsWith("=") ? 1 : 0;
			return Math.floor((clean.length * 3) / 4) - padding;
		}
		try {
			return new TextEncoder().encode(decodeURIComponent(payload)).length;
		} catch {
			return null;
		}
	}

	const entry = getResourceEntry(src);
	// 0 = risorsa cross-origin senza Timing-Allow-Origin (o dato non disponibile)
	const size = entry?.decodedBodySize || entry?.encodedBodySize || 0;
	return size > 0 ? size : null;
}

/**
 * Metadati di un'immagine già caricata.
 * @param {HTMLImageElement} img
 * @param {{ json?: boolean }} [options] json: true = restituisce una stringa JSON
 * @returns {{width:number, height:number, orientation:string, mime:string|null, size:number|null}|string|null}
 *          null se l'immagine non è caricata o è in errore
 */
export function getImageMetadata(img, { json = false } = {}) {
	if (!img?.complete || !img.naturalWidth || !img.naturalHeight) return null;

	const src = getSource(img);
	const width = img.naturalWidth;
	const height = img.naturalHeight;
	const metadata = {
		width,
		height,
		orientation: getOrientation(width, height),
		mime: getMimeType(src),
		size: getImageSize(src),
	};
	return json ? JSON.stringify(metadata) : metadata;
}

/** Rimuove data-width, data-height, data-orientation, data-mime, data-size. */
export function clearImageMetadata(el) {
	if (!el?.dataset) return;
	for (const key of DATASET_KEYS) delete el.dataset[key];
}

/**
 * Scrive i metadati come data-* e li restituisce.
 * @param {HTMLImageElement} img immagine da cui leggere i metadati
 * @param {{ target?: HTMLElement }} [options] target: elemento su cui scrivere (default: img stessa)
 * @returns {object|null} i metadati, o null se l'immagine non è caricata (in quel caso i data-* vengono rimossi)
 */
export function setImageMetadata(img, { target = img } = {}) {
	const metadata = getImageMetadata(img);
	clearImageMetadata(target);
	if (!metadata || !target?.dataset) return metadata;

	for (const key of DATASET_KEYS) {
		if (metadata[key] != null) target.dataset[key] = String(metadata[key]);
	}
	return metadata;
}
