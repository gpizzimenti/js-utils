/*---------------------------------------------------------------------------------------*/

export const nextFrame = (fn) =>
	//https://dev.to/nikitadmitr/the-other-side-of-using-requestanimationframe-4jk6
	requestAnimationFrame(() => {
		requestAnimationFrame(fn);
	});

/*---------------------------------------------------------------------------------------*/

export const softExec = (fn, wait = 5000) => {
	if ("requestIdleCallback" in window) {
		requestIdleCallback(fn, {
			timeout: wait,
		});
	} else if ("requestAnimationFrame" in window) {
		//https://web.dev/articles/optimize-inp
		requestAnimationFrame(() => {
		    setTimeout(fn, 0);
		});
	} else {
		setTimeout(fn, 0);
	}
};

/*---------------------------------------------------------------------------------------*/

export const debounce = (fn, timeout = 300) => {
	let timer;
	const debounced = function (...args) {
		clearTimeout(timer);
		timer = setTimeout(() => fn.apply(this, args), timeout);
	};
	debounced.cancel = () => clearTimeout(timer);
	return debounced;
};

/*---------------------------------------------------------------------------------------*/

export const throttle = (fn, timeout = 300) => {
	let waiting = false;
	return function (...args) {
		if (!waiting) {
			fn.apply(this, args);
			waiting = true;
			setTimeout(() => {
				waiting = false;
			}, timeout);
		}
	};
};

/*---------------------------------------------------------------------------------------*/

export const createDeferred = () => {
    let resolvePromise;
    let rejectPromise;
    let settled = false;

    const promise = new Promise((resolve, reject) => {
        resolvePromise = resolve;
        rejectPromise = reject;
    });

    return {
        promise,

        resolve(value) {
            if (settled) return false;
            settled = true;
            resolvePromise(value);
            return true;
        },

        reject(error) {
            if (settled) return false;
            settled = true;
            rejectPromise(error);
            return true;
        }
    };
};

/*---------------------------------------------------------------------------------------*/

export const settleDeferredByKey = (pending, key, value, reject) => {
    const deferred = pending.get(key);

    if (!deferred) {
        throw new Error(`Chiave inesistente: ${key}`);
    }

    if (reject)
     deferred.reject(value);
    else
     deferred.resolve(value);
};

/*---------------------------------------------------------------------------------------*/
/**
 * Esegue `fn` subito, senza attendere l'idle. Un'eccezione sincrona o una promise rifiutata
 * vengono loggate e non si propagano. Restituisce il valore di `fn`.
 */
export const runNow = (fn) => {
	try {
		const result = fn();
		if (typeof result?.catch === "function") result.catch((error) => console.warn(error));
		return result;
	} catch (error) {
		console.warn(error);
	}
};

/*---------------------------------------------------------------------------------------*/
