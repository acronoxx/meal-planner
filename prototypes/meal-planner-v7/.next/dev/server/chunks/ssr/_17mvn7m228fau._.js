module.exports = [
"[project]/.figma/make/site.json.[json].cjs [app-rsc] (ecmascript)", ((__turbopack_context__, module, exports) => {

module.exports = {};
}),
"[project]/src/app/(frontend)/layout.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>RootLayout,
    "metadata",
    ()=>metadata
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-jsx-dev-runtime.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$script$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/script.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$make$2d$custom$2d$code$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/make-custom-code.tsx [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$make$2d$site$2d$settings$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/make-site-settings.ts [app-rsc] (ecmascript)");
;
;
;
;
;
const defaultTitle = "Table d’Alexis";
const title = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$make$2d$site$2d$settings$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["makeSiteSettings"].title ?? defaultTitle;
const description = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$make$2d$site$2d$settings$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["makeSiteSettings"].description ?? "Planificateur de repas hebdomadaire et suivi nutritionnel d’Alexis";
const favicon = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$make$2d$site$2d$settings$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["makeSiteSettings"].icons?.icon ?? "/favicon.svg";
const socialImage = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$make$2d$site$2d$settings$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["makeSiteSettings"].openGraph?.image;
const googleAnalyticsId = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$make$2d$site$2d$settings$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["sanitizeHtmlAttribute"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$make$2d$site$2d$settings$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["makeSiteSettings"].analytics?.googleAnalyticsId);
const metadata = {
    metadataBase: new URL(("TURBOPACK compile-time value", "http://localhost:3000") || "http://localhost:3000"),
    title,
    description,
    robots: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$make$2d$site$2d$settings$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["makeSiteSettings"].robots?.index === false ? {
        follow: false,
        index: false
    } : undefined,
    icons: favicon ? {
        icon: favicon
    } : undefined,
    openGraph: {
        title,
        description,
        images: socialImage ? [
            socialImage
        ] : undefined
    },
    twitter: socialImage ? {
        card: "summary_large_image",
        images: [
            socialImage
        ]
    } : undefined
};
function RootLayout({ children }) {
    const language = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$make$2d$site$2d$settings$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["sanitizeHtmlAttribute"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$make$2d$site$2d$settings$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["makeSiteSettings"].language) || "en";
    const addBypassLinks = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$make$2d$site$2d$settings$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["makeSiteSettings"].accessibility?.addBypassLinks === true;
    const customScripts = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$make$2d$site$2d$settings$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["makeSiteSettings"].customScripts;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("html", {
        lang: language === "en" ? "fr" : language,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("head", {
                children: [
                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$make$2d$custom$2d$code$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["renderHeadCustomCode"])(customScripts?.headStart, "head-start"),
                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$make$2d$custom$2d$code$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["renderHeadCustomCode"])(customScripts?.headEnd, "head-end")
                ]
            }, void 0, true, {
                fileName: "[project]/src/app/(frontend)/layout.tsx",
                lineNumber: 57,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("body", {
                className: "min-h-screen bg-[#f5f6f1] text-[#263129] antialiased",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$make$2d$custom$2d$code$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["BodyCustomCode"], {
                        html: customScripts?.bodyStart
                    }, void 0, false, {
                        fileName: "[project]/src/app/(frontend)/layout.tsx",
                        lineNumber: 62,
                        columnNumber: 9
                    }, this),
                    addBypassLinks && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                        className: "figma-bypass-link",
                        href: "#root",
                        children: "Skip to content"
                    }, void 0, false, {
                        fileName: "[project]/src/app/(frontend)/layout.tsx",
                        lineNumber: 64,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        id: "root",
                        tabIndex: -1,
                        children: children
                    }, void 0, false, {
                        fileName: "[project]/src/app/(frontend)/layout.tsx",
                        lineNumber: 68,
                        columnNumber: 9
                    }, this),
                    googleAnalyticsId && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["Fragment"], {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$script$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"], {
                                src: `https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsId}`,
                                strategy: "afterInteractive"
                            }, void 0, false, {
                                fileName: "[project]/src/app/(frontend)/layout.tsx",
                                lineNumber: 73,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$script$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"], {
                                id: "figma-google-analytics",
                                strategy: "afterInteractive",
                                children: `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', ${JSON.stringify(googleAnalyticsId)});
`
                            }, void 0, false, {
                                fileName: "[project]/src/app/(frontend)/layout.tsx",
                                lineNumber: 77,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/app/(frontend)/layout.tsx",
                        lineNumber: 72,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$make$2d$custom$2d$code$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["BodyCustomCode"], {
                        html: customScripts?.bodyEnd
                    }, void 0, false, {
                        fileName: "[project]/src/app/(frontend)/layout.tsx",
                        lineNumber: 87,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/app/(frontend)/layout.tsx",
                lineNumber: 61,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/app/(frontend)/layout.tsx",
        lineNumber: 56,
        columnNumber: 5
    }, this);
}
}),
"[project]/src/app/(frontend)/layout.tsx [app-rsc] (ecmascript, Next.js Server Component)", (function(__turbopack_context__){

__turbopack_context__.n(__turbopack_context__.i("[project]/src/app/(frontend)/layout.tsx [app-rsc] (ecmascript)"));
}),
"[project]/src/lib/make-custom-code.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "BodyCustomCode",
    ()=>BodyCustomCode,
    "renderHeadCustomCode",
    ()=>renderHeadCustomCode
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-jsx-dev-runtime.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$html$2d$react$2d$parser$2f$esm$2f$index$2e$mjs__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/html-react-parser/esm/index.mjs [app-rsc] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$html$2d$react$2d$parser$2f$lib$2f$index$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/html-react-parser/lib/index.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$script$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/script.js [app-rsc] (ecmascript)");
;
;
;
;
const supportedHeadElements = new Set([
    "base",
    "link",
    "meta",
    "noscript",
    "style",
    "title"
]);
function renderHeadCustomCode(html, slot) {
    if (!html) return null;
    let scriptIndex = 0;
    const options = {
        replace (domNode) {
            if (domNode instanceof __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$html$2d$react$2d$parser$2f$lib$2f$index$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["Element"] && domNode.name === "script") {
                const props = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$html$2d$react$2d$parser$2f$lib$2f$index$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["attributesToProps"])(domNode.attribs);
                const id = props.id || `figma-custom-code-${slot}-${scriptIndex}`;
                scriptIndex += 1;
                const contents = domNode.children.map((child)=>child.type === "text" ? child.data : "").join("");
                const scriptContents = contents.trim() ? contents : undefined;
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$script$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"], {
                    ...props,
                    id: id,
                    strategy: "afterInteractive",
                    children: scriptContents
                }, void 0, false, {
                    fileName: "[project]/src/lib/make-custom-code.tsx",
                    lineNumber: 39,
                    columnNumber: 11
                }, this);
            }
            if (domNode.parent && domNode.parent.type !== "root") return;
            if (domNode instanceof __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$html$2d$react$2d$parser$2f$lib$2f$index$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["Element"] && supportedHeadElements.has(domNode.name)) {
                return;
            }
            // Head custom code can contain whitespace, comments, or body-only HTML.
            // Only elements React and HTML support in <head> are rendered here.
            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"].Fragment, {}, void 0, false, {
                fileName: "[project]/src/lib/make-custom-code.tsx",
                lineNumber: 55,
                columnNumber: 14
            }, this);
        }
    };
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$html$2d$react$2d$parser$2f$esm$2f$index$2e$mjs__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__["default"])(html, options);
}
function BodyCustomCode({ html }) {
    if (!html) return null;
    const contents = {
        __html: html
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "figma-custom-code-fragment",
        suppressHydrationWarning: true,
        dangerouslySetInnerHTML: contents
    }, void 0, false, {
        fileName: "[project]/src/lib/make-custom-code.tsx",
        lineNumber: 67,
        columnNumber: 5
    }, this);
}
}),
"[project]/src/lib/make-site-settings.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "makeSiteSettings",
    ()=>makeSiteSettings,
    "sanitizeHtmlAttribute",
    ()=>sanitizeHtmlAttribute
]);
var __TURBOPACK__imported__module__$5b$project$5d2f2e$figma$2f$make$2f$site$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/.figma/make/site.json.[json].cjs [app-rsc] (ecmascript)");
;
const makeSiteSettings = __TURBOPACK__imported__module__$5b$project$5d2f2e$figma$2f$make$2f$site$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"];
function sanitizeHtmlAttribute(value) {
    return value?.replace(/[^a-zA-Z0-9_-]/g, '') || '';
}
}),
];

//# sourceMappingURL=_17mvn7m228fau._.js.map