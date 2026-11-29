import { escapeHtml } from "../domUtils/domUtils.min.js";

//some code from from https://stackoverflow.com/a/68640371

// Etichetta di dominio: inizia e finisce con alfanumerico, trattini solo all'interno.
// Forma non ambigua (niente quantificatori annidati) per evitare backtracking esponenziale.
const RX_URL_LABEL = "[a-z\\d](?:[a-z\\d-]*[a-z\\d])?";
const RX_URL_DOMAIN = `(?:${RX_URL_LABEL}\\.)+[a-z]{2,}`;
const RX_URL_IPV4 = "(?:\\d{1,3}\\.){3}\\d{1,3}";

const RX_URL =
	"(?<![@\\w])" + // negative lookbehind to avoid matching emails
	"(?:" +
	`https?:\\/\\/(?:${RX_URL_DOMAIN}|${RX_URL_IPV4})` + // http(s):// + dominio o IPv4
	"|" +
	`www\\.${RX_URL_DOMAIN}` + // oppure www. + dominio (gli IP nudi non vengono linkati)
	")" +
	"(?::\\d+)?(?:\\/[-a-z\\d%_.~+]*)*" + // port and path
	"(?:\\?[;&a-z\\d%_.~+=-]*)?" + // query string
	"(?:\\#[-a-z\\d_]*)?";

// Punteggiatura finale che quasi sempre appartiene alla frase e non all'URL
const RX_TRAILING_PUNCTUATION = /[.,;:!?]+$/;

const RX_EMAIL = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

// Nomi di attributo validi in HTML (niente spazi, virgolette, >, /, =)
const RX_ATTRIBUTE_NAME = /^[^\s"'>/=]+$/;

const attributesToStr = (attributes) =>
	Object.entries(attributes)
		.filter(([name]) => RX_ATTRIBUTE_NAME.test(name))
		.map(([name, value]) => `${name}="${escapeHtml(value)}"`)
		.join(" ");

export const urlify = (txt, attributes) => {
	let attributesString = `target="_blank" rel="nofollow noopener noreferrer"`;

	if (
		typeof attributes === "object" &&
		!Array.isArray(attributes) &&
		attributes !== null
	)
		attributesString = attributesToStr(attributes);
	else if (attributes) attributesString = attributes;

	attributesString = attributesString.trim();
	if (attributesString) attributesString = " " + attributesString;

	return txt.replaceAll(new RegExp(RX_URL, "gim"), (match) => {
		const trailing = match.match(RX_TRAILING_PUNCTUATION)?.[0] ?? "";
		const url = trailing ? match.slice(0, -trailing.length) : match;
		// Determine if we need to add http:// prefix
		const href = /^https?:\/\//i.test(url) ? url : `http://${url}`;
		return `<a${attributesString} href="${href}">${url}</a>${trailing}`;
	});
};

export const emailify = (text) =>
	text.replace(RX_EMAIL, (email) => `<a href="mailto:${email}">${email}</a>`);

export const extractAnchors = (html, hrefsOnly) => {
	// DOMParser: il documento creato è inerte (niente script, niente caricamento
	// di immagini, niente handler onerror), a differenza di innerHTML su un div.
	const doc = new DOMParser().parseFromString(html, "text/html");

	const anchorsSet = new Set();
	for (const anchor of doc.getElementsByTagName("a")) {
		// Scarta i link senza href reale (assente o vuoto, che risolverebbe all'URL della pagina)
		if (anchor.getAttribute("href")?.trim()) {
			anchorsSet.add(hrefsOnly ? anchor.href : anchor);
		}
	}

	return anchorsSet;
};

/*---------------------------------------------------------------------------------------*/

export const normalizeDiacritics = (text) =>
	text
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.normalize("NFC");

/*---------------------------------------------------------------------------------------*/

// Come NVL di Oracle: null, undefined e stringa vuota sono "nulli"; 0 e false no.
export const nvl = (str, dflt) =>
	str === null || str === undefined || str === "" ? (dflt ?? "") : str;
