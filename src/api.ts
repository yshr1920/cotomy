import dayjs from 'dayjs';
import timezone from 'dayjs/plugin/timezone';
import utc from 'dayjs/plugin/utc';
import { StatusCodes } from "http-status-codes";
import { CotomyDebugFeature, CotomyDebugSettings } from './debug';
import { CotomyElement } from "./view";

dayjs.extend(utc);
dayjs.extend(timezone);



//#region 例外クラス
// 共通基底例外
export class CotomyApiException extends Error {
    constructor(
        public readonly status: number,
        public readonly message: string,
        public readonly response: CotomyApiResponse,
        public readonly bodyText: string = ""
    ) {
        super(message);
        this.name = "CotomyApiException";
    }
}

// クライアントエラー系
export class CotomyHttpClientError extends CotomyApiException {
    constructor(status: number, message: string, response: CotomyApiResponse, body = "") {
        super(status, message, response, body);
        this.name = "CotomyHttpClientError";
    }
}
export class CotomyUnauthorizedException extends CotomyHttpClientError {
    constructor(status: number, message: string, response: CotomyApiResponse, body = "") {
        super(status, message, response, body);
        this.name = "CotomyUnauthorizedException";
    }
}
export class CotomyForbiddenException extends CotomyHttpClientError {
    constructor(status: number, message: string, response: CotomyApiResponse, body = "") {
        super(status, message, response, body);
        this.name = "CotomyForbiddenException";
    }
}
export class CotomyNotFoundException extends CotomyHttpClientError {
    constructor(status: number, message: string, response: CotomyApiResponse, body = "") {
        super(status, message, response, body);
        this.name = "CotomyNotFoundException";
    }
}
export class CotomyConflictException extends CotomyHttpClientError {
    constructor(status: number, message: string, response: CotomyApiResponse, body = "") {
        super(status, message, response, body);
        this.name = "CotomyConflictException";
    }
}

export class CotomyRequestInvalidException extends CotomyHttpClientError {
    constructor(status: number, message: string, response: CotomyApiResponse, body = "") {
        super(status, message, response, body);
        this.name = "CotomyRequestInvalidException";
    }
}

export class CotomyTooManyRequestsException extends CotomyHttpClientError {
    constructor(status: number, message: string, response: CotomyApiResponse, body = "") {
        super(status, message, response, body);
        this.name = "CotomyTooManyRequestsException";
    }
}

export class CotomyHttpServerError extends CotomyApiException {
    constructor(status: number, message: string, response: CotomyApiResponse, body = "") {
        super(status, message, response, body);
        this.name = "CotomyHttpServerError";
    }
}

export class CotomyResponseJsonParseException extends Error {
    constructor(message: string = "Failed to parse JSON response.") {
        super(message);
        this.name = "CotomyResponseJsonParseException";
    }
}
export class CotomyInvalidFormDataBodyException extends Error {
    constructor(message: string = "Body must be an instance of FormData.") {
        super(message);
        this.name = "CotomyInvalidFormDataBodyException";
    }
}

//#endregion 例外クラス


//#region 定数定義

class Methods {
    public static readonly GET = 'GET';
    public static readonly POST = 'POST';
    public static readonly PUT = 'PUT';
    public static readonly PATCH = 'PATCH';
    public static readonly DELETE = 'DELETE';
    public static readonly HEAD = 'HEAD';
    public static readonly OPTIONS = 'OPTIONS';
    public static readonly TRACE = 'TRACE';
    public static readonly CONNECT = 'CONNECT';
}

class ResponseMessages {
    private static readonly _responseMessages: { [key: number]: string } = {
        [StatusCodes.BAD_REQUEST]: "There is an error in the input. Please check and try again.",
        [StatusCodes.UNAUTHORIZED]: "You are not authenticated. Please log in again.",
        [StatusCodes.FORBIDDEN]: "You do not have permission to use this feature. If necessary, please contact the administrator.",
        [StatusCodes.NOT_FOUND]: "The specified information could not be found. It may have been deleted. Please start over or contact the administrator.",
        [StatusCodes.METHOD_NOT_ALLOWED]: "This operation is currently prohibited on the server.",
        [StatusCodes.NOT_ACCEPTABLE]: "The request cannot be accepted. Processing has been stopped.",
        [StatusCodes.PROXY_AUTHENTICATION_REQUIRED]: "Proxy authentication is required for internet access.",
        [StatusCodes.REQUEST_TIMEOUT]: "The request timed out. Please try again.",
        [StatusCodes.CONFLICT]: "The identifier you are trying to register already exists. Please check the content and try again.",
        [StatusCodes.PAYMENT_REQUIRED]: "Payment is required for this operation. Please check.",
        [StatusCodes.GONE]: "The requested resource is no longer available.",
        [StatusCodes.LENGTH_REQUIRED]: "The Content-Length header field is required for the request.",
        [StatusCodes.PRECONDITION_FAILED]: "The request failed because the precondition was not met.",
        [StatusCodes.UNSUPPORTED_MEDIA_TYPE]: "The requested media type is not supported.",
        [StatusCodes.EXPECTATION_FAILED]: "The server cannot meet the Expect header of the request.",
        [StatusCodes.MISDIRECTED_REQUEST]: "The server cannot appropriately process this request.",
        [StatusCodes.UNPROCESSABLE_ENTITY]: "There is an error in the request content.",
        [StatusCodes.LOCKED]: "The requested resource is locked.",
        [StatusCodes.FAILED_DEPENDENCY]: "The request failed due to dependency on a previous failed request.",
        [StatusCodes.UPGRADE_REQUIRED]: "A protocol upgrade is required to perform this operation.",
        [StatusCodes.PRECONDITION_REQUIRED]: "This request requires a precondition.",
        [StatusCodes.TOO_MANY_REQUESTS]: "Too many requests have been sent in a short time. Please wait and try again.",
        [StatusCodes.REQUEST_HEADER_FIELDS_TOO_LARGE]: "The request headers are too large.",
        [StatusCodes.INTERNAL_SERVER_ERROR]: "An unexpected error occurred. Please try again later.",
        [StatusCodes.BAD_GATEWAY]: "The server is currently overloaded. Please wait and try again later.",
        [StatusCodes.SERVICE_UNAVAILABLE]: "The service is temporarily unavailable. Please try again later.",
        [StatusCodes.GATEWAY_TIMEOUT]: "The communication timed out. Please try again.",
        [StatusCodes.HTTP_VERSION_NOT_SUPPORTED]: "The current communication method is not supported.",
        [StatusCodes.NOT_IMPLEMENTED]: "The server does not support the requested functionality.",
        [StatusCodes.INSUFFICIENT_STORAGE]: "The server has insufficient storage.",
        [StatusCodes.NETWORK_AUTHENTICATION_REQUIRED]: "Network authentication is required.",
        413: "The payload of the request is too large. Please check the size.", // PAYLOAD_TOO_LARGE
        414: "The request URI is too long.", // URI_TOO_LONG
        416: "The requested range is invalid.", // RANGE_NOT_SATISFIABLE
        508: "The server detected a loop.", // LOOP_DETECTED
        510: "The request does not include the required extensions.", // NOT_EXTENDED
    };

    public static getMessage(status: number): string {
        return this._responseMessages[status] || `Unexpected error: ${status}`;
    }
}

//#endregion 定数定義







//#region APIレスポンスクラス

export class CotomyApiResponse {
    private _object: any | null = null;
    private _text: string | null = null;

    public constructor(private readonly _response?: Response | null) {
    }

    public get available(): boolean {
        return !!this._response;
    }

    public get empty(): boolean {
        return !this._response || this._response.status === 0;
    }

    public get ok(): boolean {
        return this._response?.ok ?? false;
    }

    public get status(): number {
        return this._response?.status ?? 0;
    }

    public get statusText(): string {
        return this._response?.statusText ?? '';
    }

    public get headers(): Headers {
        return this._response?.headers ?? new Headers();
    }

    public async textAsync(): Promise<string> {
        if (!this._response) return "";
        return this._text ?? (this._text = await this._response?.text());
    }

    /**
     * Centralized helper to ensure response JSON is parsed exactly once.
     */
    private async _ensureJsonParsedAsync(defaultValue: any): Promise<any> {
        if (this._response && this._object === null) {
            try {
                const text = await this.textAsync();
                if (!text) {
                    this._object = defaultValue;
                } else {
                    this._object = JSON.parse(text);
                }
            } catch (error) {
                throw new CotomyResponseJsonParseException(
                    `Failed to parse JSON response: ${error instanceof Error ? error.message : String(error)}`
                );
            }
        }
        return this._object ?? defaultValue;
    }

    public async objectAsync<T = any>(defaultValue: T = {} as T): Promise<T> {
        return await this._ensureJsonParsedAsync(defaultValue);
    }

    public async arrayAsync<T = any>(defaultValue: T[] = []): Promise<T[]> {
        const parsed = await this._ensureJsonParsedAsync(defaultValue);
        return Array.isArray(parsed) ? parsed : defaultValue;
    }
}

//#endregion APIレスポンスクラス




//#region APIから取得したデータの展開

export interface ICotomyBindNameGenerator {
    create(name: string, parent?: string): string;
    createIndex(parent: string | undefined, index: number): string;
}

export class CotomyBracketBindNameGenerator implements ICotomyBindNameGenerator {
    create(name: string, parent?: string): string {
        return parent ? `${parent}[${name}]` : name;
    }

    createIndex(parent: string | undefined, index: number): string {
        return this.create(String(index), parent);
    }
}

export class CotomyDotBindNameGenerator implements ICotomyBindNameGenerator {
    create(name: string, parent?: string): string {
        return parent ? `${parent}.${name}` : name;
    }

    createIndex(parent: string | undefined, index: number): string {
        return parent ? `${parent}[${index}]` : `[${index}]`;
    }
}

export class CotomyViewRenderer {
    private static _defaultBindNameGenerator: ICotomyBindNameGenerator | null = null;
    public static get defaultBindNameGenerator(): ICotomyBindNameGenerator {
        return this._defaultBindNameGenerator ?? new CotomyBracketBindNameGenerator(); 
    }
    public static set defaultBindNameGenerator(generator: ICotomyBindNameGenerator) {
        this._defaultBindNameGenerator = generator;
    }
    public static resetDefaultBindNameGenerator(): void {
        this._defaultBindNameGenerator = null;
    }

    
    public constructor(
        public readonly element: CotomyElement,
        public readonly bindNameGenerator: ICotomyBindNameGenerator = CotomyViewRenderer.defaultBindNameGenerator
    ) {
    }

    private _renderers: { [key: string]: (element: CotomyElement, value: any) => void } = {};
    public renderer(type: string, callback: (element: CotomyElement, value: any) => void): this {
        this._renderers[type.trim().toLowerCase()] = callback;
        return this;
    }
    protected get renderers(): { [key: string]: (element: CotomyElement, value: any) => void } {
        this.initialize();
        return this._renderers;
    }

    private _initialized: boolean = false;
    protected get initialized(): boolean {
        return this._initialized;
    }

    protected initialize(): this {
        if (!this.initialized) {
            this.renderer("mail", (element, value) => {
                if (value) {
                    new CotomyElement({ tagname: "a", text: String(value) })
                        .attribute("href", `mailto:${value}`).appendTo(element);
                }
            });

            this.renderer("tel", (element, value) => {
                if (value) {
                    new CotomyElement({ tagname: "a", text: String(value) })
                        .attribute("href", `tel:${value}`).appendTo(element);
                }
            });
            
            this.renderer("url", (element, value) => {
                if (value) {
                    const text = String(value);
                    let url: URL;
                    try {
                        // DOMParser-created elements belong to an inert document until attached.
                        const ownerDocument = element.element.ownerDocument;
                        const baseURI = ownerDocument.defaultView ? ownerDocument.baseURI : document.baseURI;
                        url = new URL(text, baseURI);
                    } catch {
                        element.text = text;
                        return;
                    }
                    if (url.protocol !== "http:" && url.protocol !== "https:") {
                        element.text = text;
                        return;
                    }
                    new CotomyElement({ tagname: "a", text })
                        .attribute("href", url.href)
                        .attribute("target", "_blank")
                        .attribute("rel", "noopener noreferrer")
                        .appendTo(element);
                }
            });

            this.renderer("number", (element, value) => {
                if (value !== undefined && value !== null) {
                    // ISO 4217 通貨コード
                    const currency = element.attribute("data-cotomy-currency")
                            || element.closest("[data-cotomy-currency]")?.attribute("data-cotomy-currency");
                    const fractionDigitsAttribute = element.attribute("data-cotomy-fraction-digits")
                            || element.closest("[data-cotomy-fraction-digits]")?.attribute("data-cotomy-fraction-digits");
                    const fractionDigits = fractionDigitsAttribute ? Number.parseInt(fractionDigitsAttribute, 10) : undefined;
                    const hasFractionDigits = Number.isFinite(fractionDigits)
                            && fractionDigits && fractionDigits >= 0 && fractionDigits <= 20;

                    const options: Intl.NumberFormatOptions = {
                        ...(currency ? { style: "currency", currency } : {}),
                        ...(hasFractionDigits ? { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits } : {}),
                    };

                    const languages = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]).filter(Boolean);
                    const localeAttribute = element.attribute("data-cotomy-locale")
                            || element.closest("[data-cotomy-locale]")?.attribute("data-cotomy-locale")
                            || this.element.attribute("data-cotomy-locale")
                            || this.element.closest("[data-cotomy-locale]")?.attribute("data-cotomy-locale")
                            || languages[0]
                            || "en-US";
                    const locale = localeAttribute.includes("-") ? localeAttribute.split("-")[0] : localeAttribute;

                    element.text = new Intl.NumberFormat(locale, options).format(value);
                }
            });

            this.renderer("utc", (element, value) => {
                if (value) {
                    const hasOffset = /([+-]\d{2}:\d{2}|Z)$/.test(value);
                    const date = hasOffset ? new Date(value) : new Date(`${value}Z`);
                    if (!isNaN(date.getTime())) {
                        const format = element.attribute("data-cotomy-format") ?? "YYYY/MM/DD HH:mm";
                        const timezone = element.attribute("data-cotomy-timezone")
                                || element.closest("[data-cotomy-timezone]")?.attribute("data-cotomy-timezone");
                        const dt = dayjs(date);
                        element.text = timezone && timezone.trim() !== "" ? dt.tz(timezone).format(format) : dt.format(format);
                    }
                }
            });

            this.renderer("date", (element, value) => {
                if (value) {
                    const date = new Date(value);
                    if (!isNaN(date.getTime())) {
                        const format = element.attribute("data-cotomy-format") ?? "YYYY/MM/DD";
                        const timezone = element.attribute("data-cotomy-timezone")
                                || element.closest("[data-cotomy-timezone]")?.attribute("data-cotomy-timezone");
                        const dt = dayjs(date);
                        element.text = timezone && timezone.trim() !== "" ? dt.tz(timezone).format(format) : dt.format(format);
                    }
                }
            });

            this._initialized = true;
        }
        return this;
    }

    protected bindPrimitiveValue(propertyName: string, value: any): void {
        let renderers: { [key: string]: (element: CotomyElement, value: any) => void } | undefined;
        this.element.find(`[data-cotomy-bind="${propertyName}" i]`).forEach(element => {
            if (CotomyDebugSettings.isEnabled(CotomyDebugFeature.Bind)) {
                console.debug("Binding data to element.");
            }
            const type = element.attribute("data-cotomy-bindtype")?.trim().toLowerCase();
            if (type) {
                renderers ??= Object.fromEntries(
                    Object.entries(this.renderers).map(([key, renderer]) => [key.toLowerCase(), renderer])
                );
                if (renderers[type]) {
                    renderers[type](element, value);
                    return;
                }
            }
            element.text = String(value ?? "");
        });
    }

    protected async applyArrayAsync(values: any[], propertyName: string): Promise<void> {
        for (let index = 0; index < values.length; index++) {
            const item = values[index];
            const itemName = this.bindNameGenerator.createIndex(propertyName, index);
            if (Array.isArray(item)) {
                await this.applyArrayAsync(item, itemName);
                continue;
            }
            if (item && typeof item === "object") {
                await this.applyObjectAsync(item, itemName);
                continue;
            }
            this.bindPrimitiveValue(itemName, item);
        }
    }

    protected async applyObjectAsync(target: any, propertyName: string | undefined = undefined): Promise<void> {
        if (!propertyName) {
            this.element.find("[data-cotomy-bind]").forEach(e => e.clear());
        }
        for (const [key, value] of Object.entries(await target)) {
            const pname = this.bindNameGenerator.create(key, propertyName);
            if (Array.isArray(value)) {
                await this.applyArrayAsync(value, pname);
                continue;
            }
            if (value && typeof value === "object") {
                await this.applyObjectAsync(value, pname);
                continue;
            }
            this.bindPrimitiveValue(pname, value);
        }
    }

    public async applyAsync(respose: CotomyApiResponse | any): Promise<this> {
        if (respose instanceof CotomyApiResponse) {
            if (!respose.available) {
                throw new Error("Response is not available.");
            }
            await this.applyObjectAsync(await respose.objectAsync());
        } else {
            await this.applyObjectAsync(respose);
        }
        return this;
    }
}

//#endregion



//#region インターフェース定義

export interface ICotomyApiOptions {
    baseUrl?: string | null;
    headers?: Record<string, string> | null;
    credentials?: RequestCredentials | null;
    redirect?: RequestRedirect | null;
    cache?: RequestCache | null;
    referrerPolicy?: ReferrerPolicy | null;
    mode?: RequestMode | null;
    keepalive?: boolean | null;
    integrity?: string | null;
}

export interface ICotomyRestSubmitForm {
    method: string;
    action: string;
    body: globalThis.FormData | Record<string, string> | any;
}

//#endregion インターフェース定義




export class CotomyApi {
    private readonly _abortController: AbortController = new AbortController();

    public constructor(private readonly _options: ICotomyApiOptions = {
            baseUrl: null, headers: null, credentials: null, redirect: null,
            cache: null, referrerPolicy: null, mode: null, keepalive: true,
            integrity: '', }) {
    }

    public get baseUrl(): string {
        return this._options.baseUrl || '';
    }

    public get headers(): Record<string, string> {
        return this._options.headers || {};
    }

    public get credentials(): RequestCredentials {
        return this._options.credentials || 'same-origin';
    }

    public get redirect(): RequestRedirect {
        return this._options.redirect || 'follow';
    }

    public get cache(): RequestCache {
        return this._options.cache || 'no-cache';
    }

    public get referrerPolicy(): ReferrerPolicy {
        return this._options.referrerPolicy || 'no-referrer';
    }

    public get mode(): RequestMode {
        return this._options.mode || 'cors';
    }

    public get keepalive(): boolean {
        return this._options.keepalive ?? true;
    }

    public get integrity(): string {
        return this._options.integrity || '';
    }

    public get abortController(): AbortController {
        return this._abortController;
    }


    private async requestAsync<T extends CotomyApiResponse = CotomyApiResponse>(method: string, path: string, body?: globalThis.FormData | Record<string, string> | any, signal?: AbortSignal, responseType?: new (response?: Response | null) => T): Promise<T> {
        if (CotomyDebugSettings.isEnabled(CotomyDebugFeature.Api)) {
            console.debug("API request:", method);
        }

        //#region Content-Type毎のbody変換処理

        const bodyTransformers: { [key: string]: (body: globalThis.FormData | Record<string, string> | any) => any } = {
            "application/json": (body) => JSON.stringify(body),
            "application/x-www-form-urlencoded": (body) => {
                if (body instanceof globalThis.FormData) {
                    let params = new URLSearchParams();
                    body.forEach((value, key) => {
                        params.append(key, String(value));
                    });
                    return params.toString();
                } else {
                    return new URLSearchParams(body).toString();
                }
            },
            "multipart/form-data": (body) => {
                if (body instanceof globalThis.FormData) {
                    return body;
                }
                const formData = new globalThis.FormData();
                for (const [key, value] of Object.entries(body)) {
                    formData.append(key, String(value));
                }
                return formData;
            }        
        };

        //#endregion


        // 先頭がアルファベットの場合は絶対または相対URLとみなす
        // それ以外はベースURLを使用して組み立てる
        const url = /^[a-zA-Z]/.test(path) ? path
                : `${(this.baseUrl || '').replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
        const headers = new Headers(this.headers);

        if (headers.has('Content-Type') &&  headers.get("Content-Type") === "multipart/form-data") {
            // multipart/form-dataの場合はbodyをFormDataとして送信するため、Content-Typeヘッダーを削除する
            headers.delete('Content-Type');
        }

        const ct = headers.get('Content-Type') || "multipart/form-data";
        if (ct === 'multipart/form-data' && body && !(body instanceof globalThis.FormData)) {
            if (typeof body !== 'object' || Array.isArray(body)) {
                throw new CotomyInvalidFormDataBodyException(
                    'Body must be FormData or a plain object when using multipart/form-data.'
                );
            }
        }
        
        const responseClass = responseType ?? CotomyApiResponse as new (response?: Response | null) => T;
        const response = new responseClass(await fetch(url, {
            method,
            headers,
            credentials: this.credentials,
            body: body ? (bodyTransformers[ct] ? bodyTransformers[ct](body) : body) : undefined,
            signal: signal ?? this._abortController.signal,
            redirect: this.redirect,
            cache: this.cache,
            referrerPolicy: this.referrerPolicy,
            mode: this.mode,
            keepalive: this.keepalive,
            integrity: this.integrity,
        }));

        if (CotomyDebugSettings.isEnabled(CotomyDebugFeature.Api)) {
            console.debug("API response status:", response.status);
        }

        // 400番台と500番台のエラーハンドリング
        if (response.status >= 400 && response.status < 600) {
            const errorBody = await response.textAsync().catch(() => 'No response body available');
            const errorMessage = response.statusText || ResponseMessages.getMessage(response.status) || `Unexpected error: ${response.status}`;
            if (CotomyDebugSettings.isEnabled(CotomyDebugFeature.Api)) {
                console.error("API request failed:", response.status);
            }
            switch (response.status) {
                case StatusCodes.BAD_REQUEST:
                case StatusCodes.UNPROCESSABLE_ENTITY:
                    throw new CotomyRequestInvalidException(response.status, errorMessage, response, errorBody);
                case StatusCodes.UNAUTHORIZED:
                    throw new CotomyUnauthorizedException(response.status, errorMessage, response, errorBody);
                case StatusCodes.FORBIDDEN:
                    throw new CotomyForbiddenException(response.status, errorMessage, response, errorBody);
                case StatusCodes.NOT_FOUND:
                    throw new CotomyNotFoundException(response.status, errorMessage, response, errorBody);
                case StatusCodes.CONFLICT:
                case StatusCodes.GONE:
                    throw new CotomyConflictException(response.status, errorMessage, response, errorBody);
                case StatusCodes.TOO_MANY_REQUESTS:
                    throw new CotomyTooManyRequestsException(response.status, errorMessage, response, errorBody);
                default:
                    if (response.status < 500) {
                        throw new CotomyHttpClientError(response.status, errorMessage, response, errorBody);
                    } else {
                        throw new CotomyHttpServerError(response.status, errorMessage, response, errorBody);
                    }
            }
        }

        return response as T;
    }


    //#region HTTPメソッド

    public async getAsync(path: string, parameters?: globalThis.FormData | Record<string, string | number>): Promise<CotomyApiResponse> {
        let queryString = '';
        if (parameters instanceof globalThis.FormData) {
            let params = new URLSearchParams();
            parameters.forEach((value, key) => {
                params.append(key, String(value));
            });
            queryString = params.toString();
        } else if (parameters) {
            queryString = new URLSearchParams(
                Object.fromEntries(
                    Object.entries(parameters).map(([key, value]) => [key, String(value)])
                )
            ).toString();
        }
        const fullUrl = queryString ? `${path}?${queryString}` : path;
        if (CotomyDebugSettings.isEnabled(CotomyDebugFeature.Api)) {
            console.debug("GET request.");
        }
        return this.requestAsync(Methods.GET, fullUrl);
    }

    public async postAsync(path: string, body: globalThis.FormData | Record<string, string | number> | any): Promise<CotomyApiResponse> {
        return this.requestAsync(Methods.POST, path, body);
    }

    public async putAsync(path: string, body: globalThis.FormData | Record<string, string | number> | any): Promise<CotomyApiResponse> {
        return this.requestAsync(Methods.PUT, path, body);
    }

    public async patchAsync(path: string, body: globalThis.FormData | Record<string, string | number> | any): Promise<CotomyApiResponse> {
        return this.requestAsync(Methods.PATCH, path, body);
    }

    public async deleteAsync(path: string): Promise<CotomyApiResponse> {
        return this.requestAsync(Methods.DELETE, path);
    }

    public async headAsync(path: string): Promise<CotomyApiResponse> {
        return this.requestAsync(Methods.HEAD, path);
    }

    public async optionsAsync(path: string): Promise<CotomyApiResponse> {
        return this.requestAsync(Methods.OPTIONS, path);
    }

    public async traceAsync(path: string): Promise<CotomyApiResponse> {
        return this.requestAsync(Methods.TRACE, path);
    }

    public async connectAsync(path: string): Promise<CotomyApiResponse> {
        return this.requestAsync(Methods.CONNECT, path);
    }

    public async submitAsync(form: ICotomyRestSubmitForm): Promise<CotomyApiResponse> {
        return form.method.toUpperCase() === Methods.GET ? this.getAsync(form.action, form.body)
                : this.requestAsync(form.method.toUpperCase(), form.action, form.body);
    }

    //#endregion HTTPメソッド
}
