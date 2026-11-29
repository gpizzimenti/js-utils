export const traverse = (obj, path) => {
	return path
		.split(".")
		.filter(Boolean)
		.reduce((acc, curr) => acc?.[curr], obj);
};

/*---------------------------------------------------------------------------------------*/

export const intersection = (list1, list2) => {
	const set1 = list1 instanceof Set ? list1 : new Set(list1);
	const set2 = list2 instanceof Set ? list2 : new Set(list2);

	return [...set1].filter((item) => set2.has(item));
};

/*---------------------------------------------------------------------------------------*/

export const sortStruct = (struct, comparator) => {
	const sortedArray = Array.from(struct).sort(
		comparator && comparator instanceof Function ? comparator : undefined,
	);

	if (struct instanceof Map) return new Map(sortedArray);
	if (struct instanceof Set) return new Set(sortedArray);

	// Array o altro iterabile: restituisce un nuovo array ordinato
	return sortedArray;
};

/*---------------------------------------------------------------------------------------*/

/* chunk* from https://www.30secondsofcode.org/js/s/split-array-into-chunks/ */

const assertPositiveInt = (n, name) => {
	if (!Number.isInteger(n) || n < 1)
		throw new RangeError(`${name} deve essere un intero >= 1 (ricevuto: ${n})`);
};

export const chunk = (arr, size) => {
	assertPositiveInt(size, "size");
	return Array.from({ length: Math.ceil(arr.length / size) }, (_v, i) =>
		arr.slice(i * size, i * size + size),
	);
};

/*---------------------------------------------------------------------------------------*/

export const chunkIntoN = (arr, n) => {
	assertPositiveInt(n, "n");
	const size = Math.ceil(arr.length / n);
	return Array.from({ length: n }, (_v, i) =>
		arr.slice(i * size, i * size + size),
	);
};

/*---------------------------------------------------------------------------------------*/

export const chunkWithMinSize = (arr, chunkSize, minChunkSize = 0) => {
	const chunks = chunk(arr, chunkSize);
	const remainder = arr.length % chunkSize;

	// Se l'ultimo chunk è incompleto e più piccolo del minimo, lo accorpa al precedente.
	// Con un solo chunk non c'è un precedente: lo si restituisce così com'è (nessun elemento perso).
	if (chunks.length > 1 && remainder !== 0 && remainder < minChunkSize) {
		const last = chunks.pop();
		chunks[chunks.length - 1].push(...last);
	}

	return chunks;
};

/*---------------------------------------------------------------------------------------*/

export const chunkify = function* (itr, size) {
	let chunk = [];
	for (const v of itr) {
		chunk.push(v);
		if (chunk.length === size) {
			yield chunk;
			chunk = [];
		}
	}
	if (chunk.length) yield chunk;
};

/*---------------------------------------------------------------------------------------*/

/**
 * Estrae il minimo o il massimo da un oggetto semplice chiave -> valore atomico.
 *
 * @param {Object} obj             Oggetto sorgente.
 * @param {"min"|"max"} [mode="max"]   Minimo o massimo.
 * @param {"key"|"value"} [target="value"]  Confronto su chiave o su valore.
 * @param {Object} [opts]
 * @param {boolean} [opts.withEntry=false]  Se true restituisce { key, value } della voce vincente
 *                                          invece del solo numero.
 * @returns {number|{key:string,value:*}|undefined}
 *          undefined se non c'è nessuna voce numericamente valida.
 */
export const extremum = function extremum(
	obj,
	mode = "max",
	target = "value",
	opts = {},
) {
	if (mode !== "min" && mode !== "max")
		throw new Error("mode deve essere 'min' o 'max'");
	if (target !== "key" && target !== "value")
		throw new Error("target deve essere 'key' o 'value'");

	const toNum = (v) => {
		if (typeof v === "number") return v;
		if (typeof v === "string" && v.trim() !== "") return Number(v);
		return NaN; // null, boolean, "", oggetti: scartati
	};

	let best; // { n, key, value }

	for (const key of Object.keys(obj)) {
		const value = obj[key];
		const n = toNum(target === "key" ? key : value);
		if (!Number.isFinite(n)) continue; // scarta NaN e Infinity

		if (best === undefined || (mode === "min" ? n < best.n : n > best.n)) {
			best = { n, key, value };
		}
	}

	if (best === undefined) return undefined;
	return opts.withEntry ? { key: best.key, value: best.value } : best.n;
};
