/*---------------------------------------------------------------------------------------*/

// `precision` = number of decimal digits kept for the seconds (default 0).
export const DecimalToDMS = (coordinate, precision = 0) => {
	const factor = 10 ** precision;
	// work on (scaled) total seconds to avoid floating point drift and handle carries (59.9999″ -> 1′)
	const totalSeconds =
		Math.round(Math.abs(coordinate) * 3600 * factor) / factor;
	const degrees = Math.floor(totalSeconds / 3600);
	const minutes = Math.floor((totalSeconds - degrees * 3600) / 60);
	const seconds = +(totalSeconds - degrees * 3600 - minutes * 60).toFixed(
		precision,
	);

	return {
		deg: degrees,
		min: minutes,
		sec: seconds,
		text: `${degrees}° ${minutes}′ ${seconds}″`,
		html: `${degrees}&#176; ${minutes}&#8242; ${seconds}&#8243;`,
	};
};

/** @deprecated use DecimalToDMS */
export const DecimaltoDMS = DecimalToDMS;

/*---------------------------------------------------------------------------------------*/

export const DMSToDecimal = (degrees, minutes, seconds, direction) => {
	const isNegative = String(degrees).trim().startsWith("-");
	let dd =
		Math.abs(Number(degrees)) +
		Number(minutes || 0) / 60 +
		Number(seconds || 0) / (60 * 60);

	const dir = String(direction || "")
		.trim()
		.toUpperCase();

	if (isNegative || dir === "S" || dir === "W") {
		dd = dd * -1;
	} // Don't do anything for N or E
	return dd;
};

/*---------------------------------------------------------------------------------------*/

export const formatDecimalToDMS = (lat, lng, precision = 0) => {
	const latitude = DecimalToDMS(lat, precision);
	const latitudeCardinal = lat >= 0 ? "N" : "S";
	const longitude = DecimalToDMS(lng, precision);
	const longitudeCardinal = lng >= 0 ? "E" : "W";

	return {
		lat: latitude.text,
		lng: longitude.text,
		latCardinal: latitudeCardinal,
		lngCardinal: longitudeCardinal,
		text: `${latitude.text} ${latitudeCardinal}, ${longitude.text} ${longitudeCardinal}`,
		html: `${latitude.html} ${latitudeCardinal}, ${longitude.html} ${longitudeCardinal}`,
	};
};

/*---------------------------------------------------------------------------------------*/

// Parses a DMS string such as `10° 30′ 15.5″ N` or `-10 30 15.5`.
const parseDMS = (value) => {
	const str = String(value);
	const numbers = str.match(/-?\d+(?:\.\d+)?/g) || [];
	const direction = (str.replace(/[\d.\-\s]/g, "").match(/[NSEW]/i) || [""])[0];

	return DMSToDecimal(numbers[0], numbers[1], numbers[2], direction);
};

// Accepts two DMS strings, or the object returned by formatDecimalToDMS.
export const formatDMSToDecimal = (lat, lng) => {
	let LAT = lat;
	let LNG = lng;

	if (lat && typeof lat === "object") {
		LAT = `${lat.lat} ${lat.latCardinal || ""}`;
		LNG = `${lat.lng} ${lat.lngCardinal || ""}`;
	}

	const latDecimal = parseDMS(LAT);
	const lngDecimal = parseDMS(LNG);

	return {
		lat: latDecimal,
		lng: lngDecimal,
		text: `${latDecimal},${lngDecimal}`,
	};
};

/*---------------------------------------------------------------------------------------*/

export const haversineDistance = (lat1, lng1, lat2, lng2) => {
	const rad = (x) => (x * Math.PI) / 180;

	const R = 6371008.8; // Earth’s mean radius in meters (IUGG)
	const dLat = rad(lat2 - lat1);
	const dLong = rad(lng2 - lng1);
	const a =
		Math.sin(dLat / 2) * Math.sin(dLat / 2) +
		Math.cos(rad(lat1)) *
			Math.cos(rad(lat2)) *
			Math.sin(dLong / 2) *
			Math.sin(dLong / 2);
	const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
	const d = R * c;
	return d; // returns the distance in meters
};

/*---------------------------------------------------------------------------------------*/

// Accepts both [lat, lng] arrays and {lat, lng} objects.
const toLatLng = (coord) =>
	Array.isArray(coord)
		? { lat: coord[0], lng: coord[1] }
		: { lat: coord?.lat, lng: coord?.lng };

// Returns the part of the polyline going from startCoord to endCoord (in that direction).
export const polylineSegment = (
	polylineCoords,
	startCoord,
	endCoord,
	tolerance = 0.00001,
) => {
	const start = toLatLng(startCoord);
	const end = toLatLng(endCoord);

	const matches = (coord, target) => {
		const { lat, lng } = toLatLng(coord);
		return (
			Math.abs(lat - target.lat) < tolerance &&
			Math.abs(lng - target.lng) < tolerance
		);
	};

	const startIndex = polylineCoords.findIndex((coord) => matches(coord, start));

	if (startIndex === -1) {
		console.warn("Start coordinate not found in polyline");
		return [];
	}

	// first occurrence of the end point after the start point
	let endIndex = -1;
	for (let i = startIndex; i < polylineCoords.length; i++) {
		if (matches(polylineCoords[i], end)) {
			endIndex = i;
			break;
		}
	}

	if (endIndex !== -1) {
		return polylineCoords.slice(startIndex, endIndex + 1);
	}

	// otherwise the nearest occurrence before the start point: walk the polyline backwards
	for (let i = startIndex - 1; i >= 0; i--) {
		if (matches(polylineCoords[i], end)) {
			return polylineCoords.slice(i, startIndex + 1).reverse();
		}
	}

	console.warn("End coordinate not found in polyline");
	return [];
};

/*---------------------------------------------------------------------------------------*/

export const reverseCoordinates = (coords) => {
	if (!Array.isArray(coords)) {
		return coords;
	}

	if (typeof coords[0] === "number") {
		// swap the first two values, keep any extra ones (e.g. altitude)
		return [coords[1], coords[0], ...coords.slice(2)];
	}

	return coords.map((coord) => reverseCoordinates(coord));
};

/*---------------------------------------------------------------------------------------*/
