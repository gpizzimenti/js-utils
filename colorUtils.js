/*-----------------------------------------------------------------------------------------------*/

// Accepts "#RGB", "#RRGGBB", "RGB" or "RRGGBB" and returns the 6-digit form without "#".
const normalizeHex = (hex) => {
	if (typeof hex !== "string") {
		throw new Error("Invalid HEX color.");
	}

	let HEX = hex.trim();

	if (HEX.indexOf("#") === 0) {
		HEX = HEX.slice(1);
	}
	// convert 3-digit hex to 6-digits.
	if (HEX.length === 3) {
		HEX = HEX[0] + HEX[0] + HEX[1] + HEX[1] + HEX[2] + HEX[2];
	}

	if (!/^[0-9a-f]{6}$/i.test(HEX)) {
		throw new Error("Invalid HEX color.");
	}

	return HEX;
};

/*-----------------------------------------------------------------------------------------------*/

export const HexToRGB = (H) => {
	const HEX = normalizeHex(H);

	return [
		Number.parseInt(HEX.slice(0, 2), 16),
		Number.parseInt(HEX.slice(2, 4), 16),
		Number.parseInt(HEX.slice(4, 6), 16),
	];
};

/*-----------------------------------------------------------------------------------------------*/

export const HexToHSL = (H) => {
	const [R, G, B] = HexToRGB(H);

	const r = R / 255;
	const g = G / 255;
	const b = B / 255;
	const cmin = Math.min(r, g, b);
	const cmax = Math.max(r, g, b);
	const delta = cmax - cmin;
	let h = 0;
	let s = 0;
	let l = 0;

	if (delta === 0) h = 0;
	else if (cmax === r) h = ((g - b) / delta) % 6;
	else if (cmax === g) h = (b - r) / delta + 2;
	else h = (r - g) / delta + 4;

	h = Math.round(h * 60);

	if (h < 0) h += 360;

	l = (cmax + cmin) / 2;
	s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));
	s = +(s * 100).toFixed(1);
	l = +(l * 100).toFixed(1);

	return [h, s, l];
};

/*-----------------------------------------------------------------------------------------------*/

// Returns [r, g, b] as integers in the 0-255 range.
export const HSLToRGB = (h, s, l) => {
	const H = ((h % 360) + 360) % 360; // normalize hue to [0, 360)
	const S = Math.min(Math.max(s, 0), 100) / 100;
	const L = Math.min(Math.max(l, 0), 100) / 100;

	const c = (1 - Math.abs(2 * L - 1)) * S;
	const x = c * (1 - Math.abs(((H / 60) % 2) - 1));
	const m = L - c / 2;
	let r = 0;
	let g = 0;
	let b = 0;

	if (H < 60) {
		r = c;
		g = x;
		b = 0;
	} else if (H < 120) {
		r = x;
		g = c;
		b = 0;
	} else if (H < 180) {
		r = 0;
		g = c;
		b = x;
	} else if (H < 240) {
		r = 0;
		g = x;
		b = c;
	} else if (H < 300) {
		r = x;
		g = 0;
		b = c;
	} else {
		r = c;
		g = 0;
		b = x;
	}

	return [
		Math.round((r + m) * 255),
		Math.round((g + m) * 255),
		Math.round((b + m) * 255),
	];
};

/*-----------------------------------------------------------------------------------------------*/

export const HSLToHex = (h, s, l) => {
	const rgb = HSLToRGB(h, s, l).map((channel) => padZero(channel.toString(16)));

	return `#${rgb[0]}${rgb[1]}${rgb[2]}`;
};

/*-----------------------------------------------------------------------------------------------*/

export const invertColor = (hex) => {
	const HEX = normalizeHex(hex);

	// invert color components
	const r = (255 - Number.parseInt(HEX.slice(0, 2), 16)).toString(16);
	const g = (255 - Number.parseInt(HEX.slice(2, 4), 16)).toString(16);
	const b = (255 - Number.parseInt(HEX.slice(4, 6), 16)).toString(16);
	// pad each with zeros and return
	return `#${padZero(r)}${padZero(g)}${padZero(b)}`;
};

/*-----------------------------------------------------------------------------------------------*/

export const getColorForPositiveInteger = (
	num,
	saturation = 70,
	lightness = 50,
) => {
	if (num < 0 || !Number.isInteger(num)) {
		throw new Error("Input must be a non-negative integer");
	}
	if (saturation < 0 || saturation > 100) {
		throw new Error("Saturation must be a value between 0 and 100");
	}
	if (lightness < 0 || lightness > 100) {
		throw new Error("Lightness must be a value between 0 and 100");
	}

	const hue = (num * 137.508) % 360; // Golden ratio multiplier for good distribution

	return HSLToHex(hue, saturation, lightness);
};

/*-----------------------------------------------------------------------------------------------*/

function padZero(str, len) {
	const LEN = len || 2;
	const zeros = new Array(LEN).join("0");
	return (zeros + str).slice(-LEN);
}

/*-----------------------------------------------------------------------------------------------*/
