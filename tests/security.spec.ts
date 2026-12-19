/// <reference types="vitest" />

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CotomyApi, CotomyApiResponse, CotomyViewRenderer } from "../src/api";
import { CotomyDebugFeature, CotomyDebugSettings } from "../src/debug";
import { CotomyEntityFillApiForm } from "../src/form";
import { CotomyElement } from "../src/view";

describe("Safe view binding", () => {
    let base: HTMLBaseElement;

    beforeEach(() => {
        base = document.createElement("base");
        base.href = "https://example.test/app/";
        document.head.append(base);
    });

    afterEach(() => {
        base.remove();
    });

    const render = async (type: string, value: string) => {
        const root = new CotomyElement(
            `<div><span data-cotomy-bind="value" data-cotomy-bindtype="${type}"></span></div>`
        );
        await new CotomyViewRenderer(root).applyAsync({ value });
        return root.element.querySelector("span")!;
    };

    it.each(["", "mail", "tel", "url"])("treats HTML as text for %s bindings", async type => {
        const value = 'https://example.test/"><img src=x onerror="window.cotomyXss=1">';
        const target = await render(type, value);
        expect(target.textContent).toBe(value);
        expect(target.querySelector("img")).toBeNull();
        expect(target.querySelector("[onerror]")).toBeNull();
        expect(target.querySelector("[onclick]")).toBeNull();
        expect(target.children.length).toBe(type ? 1 : 0);
    });

    it.each([
        ["mail", 'a" onclick="window.cotomyXss=1', 'mailto:a" onclick="window.cotomyXss=1'],
        ["tel", '123" onclick="window.cotomyXss=1', 'tel:123" onclick="window.cotomyXss=1'],
        ["mail", "user@example.test", "mailto:user@example.test"],
        ["tel", "+81-3-1234-5678", "tel:+81-3-1234-5678"],
    ])("preserves %s values without creating attributes", async (type, value, href) => {
        const target = await render(type, value);
        const anchor = target.querySelector("a")!;
        expect(anchor.getAttribute("href")).toBe(href);
        expect(anchor.textContent).toBe(value);
        expect(anchor.hasAttribute("onclick")).toBe(false);
    });

    it.each([
        ["https://other.test/path?q=a&b=c", "https://other.test/path?q=a&b=c"],
        ["http://other.test/", "http://other.test/"],
        ["../profile", "https://example.test/profile"],
        ["/profile", "https://example.test/profile"],
        ["?page=2", "https://example.test/app/?page=2"],
        ["#profile", "https://example.test/app/#profile"],
        ["//other.test/profile", "https://other.test/profile"],
    ])("links allowed URL %s", async (value, href) => {
        const target = await render("url", value);
        const anchor = target.querySelector("a")!;
        expect(anchor.getAttribute("href")).toBe(href);
        expect(anchor.textContent).toBe(value);
        expect(anchor.target).toBe("_blank");
        expect(anchor.relList.contains("noopener")).toBe(true);
        expect(anchor.relList.contains("noreferrer")).toBe(true);
    });

    it.each([
        "javascript:alert(1)",
        "JaVaScRiPt:alert(1)",
        " \tjavascript:alert(1)",
        "java\nscript:alert(1)",
        "data:text/html,<img src=x onerror=alert(1)>",
        "vbscript:msgbox(1)",
        "file:///etc/passwd",
        "mailto:user@example.test",
        "tel:123",
        "custom:profile",
        "https://[invalid",
    ])("renders unsafe or malformed URL %s as text", async value => {
        const target = await render("url", value);
        expect(target.textContent).toBe(value);
        expect(target.children.length).toBe(0);
    });

    it.each(["", "mail", "tel", "url"])("clears previous %s bindings when rebound", async type => {
        const root = new CotomyElement(
            `<div><span data-cotomy-bind="value" data-cotomy-bindtype="${type}"></span></div>`
        );
        const renderer = new CotomyViewRenderer(root);
        await renderer.applyAsync({ value: "https://example.test/" });
        await renderer.applyAsync({ value: "" });
        expect(root.element.querySelector("span")!.childNodes.length).toBe(0);
    });
});

describe("Debug security", () => {
    beforeEach(() => {
        localStorage.clear();
    });

    afterEach(() => {
        localStorage.clear();
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it("is disabled until explicitly enabled", () => {
        expect(CotomyDebugSettings.isEnabled()).toBe(false);
        for (const feature of Object.values(CotomyDebugFeature)) {
            expect(CotomyDebugSettings.isEnabled(feature)).toBe(false);
        }
    });

    it("honors a disabled feature even when all features are enabled", () => {
        CotomyDebugSettings.enableAll();
        CotomyDebugSettings.disable(CotomyDebugFeature.Api);
        expect(CotomyDebugSettings.isEnabled(CotomyDebugFeature.Api)).toBe(false);
        expect(CotomyDebugSettings.isEnabled(CotomyDebugFeature.Bind)).toBe(true);
        CotomyDebugSettings.enable(CotomyDebugFeature.Api);
        expect(CotomyDebugSettings.isEnabled(CotomyDebugFeature.Api)).toBe(true);
        CotomyDebugSettings.disable(CotomyDebugFeature.Api);
        CotomyDebugSettings.clear(CotomyDebugFeature.Api);
        expect(CotomyDebugSettings.isEnabled(CotomyDebugFeature.Api)).toBe(true);
    });

    it.each([200, 400, 403, 500])("logs metadata without secrets for HTTP %i", async status => {
        CotomyDebugSettings.enableAll();
        const debug = vi.spyOn(console, "debug").mockImplementation(() => {});
        const error = vi.spyOn(console, "error").mockImplementation(() => {});
        const secret = "cotomy-private-value";
        vi.stubGlobal("fetch", vi.fn().mockImplementation(async () =>
            new Response(JSON.stringify({ secret }), { status, statusText: secret })
        ));
        const api = new CotomyApi({
            headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" }
        });
        const request = api.postAsync(`/private/${secret}?token=${secret}`, { password: secret });
        if (status >= 400) {
            await expect(request).rejects.toMatchObject({
                status, bodyText: JSON.stringify({ secret })
            });
        } else {
            const response = await request;
            expect(await response.objectAsync()).toEqual({ secret });
        }
        await api.getAsync("/private", { token: secret }).catch(() => {});
        const calls = [...debug.mock.calls, ...error.mock.calls];
        expect(calls.length).toBeGreaterThan(0);
        expect(JSON.stringify(calls)).not.toContain(secret);
        expect(calls.flat().every(value => typeof value === "string" || typeof value === "number")).toBe(true);
        expect(debug).toHaveBeenCalledWith("API response status:", status);
    });

    it("does not log API data when API debugging is disabled globally", async () => {
        const debug = vi.spyOn(console, "debug").mockImplementation(() => {});
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}")));
        await new CotomyApi().getAsync("/private");
        expect(debug).not.toHaveBeenCalled();
    });

    it("does not expose bound values, form values, HTML or CSS with all debugging enabled", async () => {
        class FillForm extends CotomyEntityFillApiForm {
            public async fill(response: CotomyApiResponse): Promise<void> {
                await this.fillAsync(response);
            }

            public fail(response: CotomyApiResponse): void {
                this.triggerApiFailedEvent(response);
                this.triggerSubmitFailedEvent(response);
            }
        }

        CotomyDebugSettings.enableAll();
        const debug = vi.spyOn(console, "debug").mockImplementation(() => {});
        const error = vi.spyOn(console, "error").mockImplementation(() => {});
        const secret = "cotomy-private-value";
        const root = new CotomyElement({ html: '<div><span data-cotomy-bind="value"></span></div>' });
        await new CotomyViewRenderer(root).applyAsync({ value: secret });
        new CotomyElement({ tagname: "div", text: secret, css: `[root] { color: red; --secret: ${secret}; }` });
        new CotomyElement({ html: `<div>${secret}</div>` });

        const form = new FillForm(document.createElement("form"));
        new CotomyElement({ tagname: "input" }).attribute("name", "value").appendTo(form);
        const response = new CotomyApiResponse(new Response(JSON.stringify({ value: secret })));
        await form.fill(response);
        expect(form.formData().get("value")).toBe(secret);
        expect(root.text).toBe(secret);
        form.fail(response);
        const calls = [...debug.mock.calls, ...error.mock.calls];
        expect(calls.length).toBeGreaterThan(0);
        expect(JSON.stringify(calls)).not.toContain(secret);
        expect(calls.flat().every(value => typeof value === "string" || typeof value === "number")).toBe(true);
    });
});
