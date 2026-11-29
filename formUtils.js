/*-----------------------------------------------------------------------------------------------*/

export const serializeForm = (form, skipBlanks = true) => {
	const params = new URLSearchParams();

	for (const [key, value] of new FormData(form)) {
		// I File non sono serializzabili in query string: si usa il nome del file
		// (un input file vuoto produce un File con nome "").
		const str = value instanceof File ? value.name : value;

		// Stesso criterio di isFormElementBlank: i valori fatti di soli spazi sono vuoti
		if (skipBlanks && str.trim() === "") continue;

		params.append(key, str);
	}

	return params.toString();
};

/*-----------------------------------------------------------------------------------------------*/

export const serializeFormToJSON = (form) => {
	const formData = new FormData(form);

	const json = {};

	for (const entry of formData.entries()) {
		const params = json[entry[0]] || [];
		params.push(entry[1]);
		json[entry[0]] = params;
	}

	return json;
};

/*-----------------------------------------------------------------------------------------------*/

export const deserializeQueryStringToFormData = (qs) => {
	const formData = new FormData();

	const params = new URLSearchParams(qs ?? window.location.search);

	for (const [key, value] of params) {
		formData.append(key, value);
	}

	return formData;
};

/*-----------------------------------------------------------------------------------------------*/

const BLANK_DISABLED_ATTR = "data-blank-disabled";

/**
 * Disabilita i campi vuoti (così non vengono inviati) e li marca per poterli riabilitare
 * con enableBlankInputs (es. su "pageshow" quando la pagina torna dalla bfcache).
 *
 * @returns {Element[]} I campi disabilitati.
 */
export const disableBlankInputs = (form, options = {}) => {
	const {
		excludeTypes = ["hidden", "submit", "button", "reset"],
		excludeSelectors = [],
	} = options;

	const inputs = form.querySelectorAll("input, textarea, select");
	const disabled = [];

	inputs.forEach((input) => {
		// Skip excluded input types
		if (excludeTypes.includes(input.type)) return;

		// Skip excluded selectors
		if (excludeSelectors.some((selector) => input.matches(selector))) return;

		// Check if value is blank and disable
		// Già disabilitato dall'applicazione: non va toccato (né riabilitato dopo)
		if (input.disabled) return;

		if (isFormElementBlank(input)) {
			input.disabled = true;

			let className = "";
			if (options.className)
				className =
					options.className === true || options.className === "true"
						? "blank-disabled"
						: options.className;

			if (className) input.classList.add(className);
			input.setAttribute(BLANK_DISABLED_ATTR, className);
			disabled.push(input);
		}
	});

	return disabled;
};

/*-----------------------------------------------------------------------------------------------*/

/**
 * Riabilita i campi disabilitati da disableBlankInputs e rimuove la classe eventualmente aggiunta.
 */
export const enableBlankInputs = (form) => {
	form.querySelectorAll(`[${BLANK_DISABLED_ATTR}]`).forEach((input) => {
		const className = input.getAttribute(BLANK_DISABLED_ATTR);
		if (className) input.classList.remove(className);
		input.removeAttribute(BLANK_DISABLED_ATTR);
		input.disabled = false;
	});
};

/*-----------------------------------------------------------------------------------------------*/

export const isFormElementBlank = (element) => {
	if (!element) return true;

	// For checkboxes/radio buttons, consider unchecked as blank (il value non conta)
	if (element.type === "checkbox" || element.type === "radio") {
		return !element.checked;
	}

	// For select elements: blank if no selected option has a non-empty value
	if (element.tagName === "SELECT") {
		return !Array.from(element.selectedOptions).some(
			(option) => option.value.trim() !== "",
		);
	}

	// Empty string (or whitespace only)
	return !element.value || element.value.trim() === "";
};

/*-----------------------------------------------------------------------------------------------*/

export const getFormElementDisplayValue = (element) => {
	if (!element) return "";

	const tagName = element.tagName.toLowerCase();
	const type = element.type?.toLowerCase();

	// Input elements
	if (tagName === "input") {
		switch (type) {
			case "checkbox":
			case "radio":
				if (!element.checked) return "";
				// Associated label: element.labels copre sia label[for=id] sia la label
				// che contiene l'input, senza costruire selettori con l'id
				{
					const label = element.labels?.[0];
					const labelText = label?.innerText.trim();
					if (labelText) return labelText;
				}
				// Fallback to value or empty
				return element.value || "";

			case "text":
			case "search":
			case "email":
			case "password":
			case "url":
			case "tel":
			case "number":
			case "date":
			case "time":
			case "datetime-local":
			case "month":
			case "week":
			case "color":
				return element.value || "";

			case "file":
				return element.files.length > 0
					? Array.from(element.files)
							.map((f) => f.name)
							.join(", ")
					: "";

			default:
				return element.value || "";
		}
	}

	// Select elements
	if (tagName === "select") {
		// Multiple select
		if (element.multiple) {
			const selectedOptions = Array.from(element.options)
				.filter((option) => option.selected && option.value)
				.map((option) => option.innerText.trim());
			return selectedOptions.join(", ");
		}
		// Single select
		const selectedOption = element.options[element.selectedIndex];
		return selectedOption?.value ? selectedOption.innerText.trim() : "";
	}

	// Textarea
	if (tagName === "textarea") {
		return element.value || "";
	}

	// All other elements - return innerText
	return element.innerText?.trim() || "";
};

/*-----------------------------------------------------------------------------------------------*/

export const escapeHtmlAttributeValue = (value) => {
	return value
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
};

/*---------------------------------------------------------------------------------------*/
