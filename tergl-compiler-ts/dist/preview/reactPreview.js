"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.createReactPreviewHtml = createReactPreviewHtml;
exports.startPreviewServer = startPreviewServer;
const http_1 = require("http");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const BUILTIN_TAGS = new Set(['Window', 'Container', 'Text', 'Button', 'Divider', 'Link', 'Image', 'Icon']);
function createReactPreviewHtml(module, source) {
    const components = module.items.filter(item => item.kind === 'component').map(item => item.value);
    if (components.length === 0) {
        throw new Error('No components found to preview');
    }
    const rootName = detectRootComponent(source, components[0].name);
    const body = components.map(component => componentToJsx(component)).join('\n\n');
    return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Tergel+ Preview</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script crossorigin src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
    <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
    <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
    <style>
      *{margin:0;padding:0;box-sizing:border-box}
      body{min-height:100vh;background:#000;color:#e2e8f0;font-family:ui-sans-serif,system-ui,-apple-system,sans-serif;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;display:flex;justify-content:center}
      #root{min-height:100vh;width:100%}
      a{text-decoration:none}
      button{cursor:pointer;border:none;background:none;font-family:inherit}
      @keyframes trgl-fade-in{from{opacity:0}to{opacity:1}}
      @keyframes trgl-fade-up{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
      @keyframes trgl-zoom-in{from{opacity:0;transform:scale(.96)}to{opacity:1;transform:scale(1)}}
      @keyframes trgl-slide-left{from{opacity:0;transform:translateX(18px)}to{opacity:1;transform:translateX(0)}}
      @keyframes trgl-slide-right{from{opacity:0;transform:translateX(-18px)}to{opacity:1;transform:translateX(0)}}
      @keyframes trgl-pulse{0%{transform:scale(1)}50%{transform:scale(1.03)}100%{transform:scale(1)}}
      @keyframes trgl-fade-down{from{opacity:0;transform:translateY(-14px)}to{opacity:1;transform:translateY(0)}}
      @keyframes trgl-scale-up{from{opacity:0;transform:scale(.9)}to{opacity:1;transform:scale(1)}}
      @keyframes trgl-bounce-in{0%{opacity:0;transform:scale(.3)}50%{transform:scale(1.05)}70%{transform:scale(.95)}100%{opacity:1;transform:scale(1)}}
      @keyframes trgl-flip-in{from{opacity:0;transform:perspective(400px) rotateY(90deg)}to{opacity:1;transform:perspective(400px) rotateY(0)}}
      @keyframes trgl-slide-up{from{opacity:0;transform:translateY(30px)}to{opacity:1;transform:translateY(0)}}
      @keyframes trgl-glow{0%{box-shadow:0 0 5px rgba(244,63,94,.3)}50%{box-shadow:0 0 20px rgba(244,63,94,.6)}100%{box-shadow:0 0 5px rgba(244,63,94,.3)}}
      @keyframes trgl-shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}
      @keyframes trgl-float{0%{transform:translateY(0)}50%{transform:translateY(-8px)}100%{transform:translateY(0)}}
    </style>
  </head>
  <body>
    <div id="root"></div>
    <script type="text/babel" data-presets="react">
${runtimeHelpersJs()}
${body}

function AppRoot(){return React.createElement(${rootName})}
ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(AppRoot));
    </script>
  </body>
</html>
`;
}
function runtimeHelpersJs() {
    return `var MK={fade_in:'trgl-fade-in',fade_up:'trgl-fade-up',fade_down:'trgl-fade-down',zoom_in:'trgl-zoom-in',scale_up:'trgl-scale-up',bounce_in:'trgl-bounce-in',flip_in:'trgl-flip-in',slide_left:'trgl-slide-left',slide_right:'trgl-slide-right',slide_up:'trgl-slide-up',pulse:'trgl-pulse',glow:'trgl-glow',shimmer:'trgl-shimmer',float:'trgl-float'};
function mk(n){return MK[n]||'trgl-fade-in'}
function ms(dur,delay){return{animationName:mk(dur.name),animationDuration:(Number(dur.ms)||600)+'ms',animationTimingFunction:'cubic-bezier(.16,1,.3,1)',animationFillMode:'both',animationDelay:(Number(dur.d)||0)+'ms'}}
var IG={mail:'\\u2709',github:'\\u2318',twitter:'\\uD835\uDD4F',globe:'\\uD83C\\uDF10',phone:'\\uD83D\\uDCDE',map:'\\uD83D\\uDCCD',arrow_right:'\\u2192',arrow_left:'\\u2190',arrow_up:'\\u2191',arrow_down:'\\u2193',sparkles:'\\u2726',home:'\\u2302',contact:'\\u2706',code:'<\\/>',image:'\\uD83D\\uDBC0',star:'\\u2605',heart:'\\u2665',check:'\\u2713',x:'\\u2715',plus:'+',minus:'\\u2212',search:'\\uD83D\\uDD0D',settings:'\\u2699',user:'\\uD83D\\uDC64',users:'\\uD83D\\uDC65',calendar:'\\uD83D\\uDCC5',clock:'\\uD83D\\uDD50',shield:'\\uD83D\\uDEE1',zap:'\\u26A1',rocket:'\\uD83D\\uDE80',Layers:'\\u25A4',chevron_right:'\\u203A',chevron_left:'\\u2039',external_link:'\\u2197',play:'\\u25B6',pause:'\\u23F8',menu:'\\u2630',info:'\\u2139',alert:'\\u26A0',lock:'\\uD83D\\uDD12',unlock:'\\uD83D\\uDD13',eye:'\\uD83D\\uDC41',download:'\\u2B07',upload:'\\u2B06',cloud:'\\u2601',database:'\\uD83D\\uDDC4',terminal:'\\u2328',package:'\\uD83D\\uDCE6',book:'\\uD83D\\uCD56',lightbulb:'\\uD83D\\uDCA1',megaphone:'\\uD83D\\uDCE2',trophy:'\\uD83C\\uDFC6',target:'\\uD83C\\uDFAF',link:'\\uD83D\\uDD17',copy:'\\uD83D\\uDCDB',edit:'\\u270E',trash:'\\uD83D\\uDDD1',folder:'\\uD83D\\uDCC1',file:'\\uD83D\\uDCC4',chat:'\\uD83D\\uDCAC',send:'\\u27A4',bell:'\\uD83D\\uDD14',flag:'\\uD83D\\uDEA9',gift:'\\uD83C\\uDF81',music:'\\u266B',camera:'\\uD83D\\uDCF7',video:'\\uD83C\\uDFA5',mic:'\\uD83C\\uDF99',wifi:'\\uD83D\\uDCF6',battery:'\\uD83D\\uDD0B',sun:'\\u2600',moon:'\\u263E'};
function ig(n){return IG[n]||'\\u2022'}
`;
}
function startPreviewServer(directory, port) {
    const server = (0, http_1.createServer)((req, res) => {
        const requestUrl = req.url || '/';
        const cleanPath = requestUrl.split('?')[0];
        const relPath = cleanPath === '/' ? '/index.html' : cleanPath;
        const safePath = path.normalize(relPath).replace(/^(\.\.[\\/])+/, '');
        const filePath = path.join(directory, safePath);
        if (!filePath.startsWith(path.resolve(directory))) {
            res.statusCode = 403;
            res.end('Forbidden');
            return;
        }
        fs.readFile(filePath, (err, data) => {
            if (err) {
                res.statusCode = 404;
                res.end('Not found');
                return;
            }
            res.setHeader('Content-Type', contentType(filePath));
            res.end(data);
        });
    });
    server.listen(port, () => {
        console.log(`Preview running at http://localhost:${port}`);
        console.log('Press Ctrl+C to stop.');
    });
}
function contentType(filePath) {
    if (filePath.endsWith('.html'))
        return 'text/html; charset=utf-8';
    if (filePath.endsWith('.js'))
        return 'text/javascript; charset=utf-8';
    if (filePath.endsWith('.css'))
        return 'text/css; charset=utf-8';
    if (filePath.endsWith('.json'))
        return 'application/json; charset=utf-8';
    return 'text/plain; charset=utf-8';
}
function detectRootComponent(source, fallback) {
    const match = source.match(/launch\s*<\s*([A-Za-z_][A-Za-z0-9_]*)\s*>/);
    if (match && match[1])
        return match[1];
    return fallback;
}
function componentToJsx(component) {
    const stateDecls = [];
    const computedDecls = [];
    const exprDecls = [];
    for (const decl of component.body.declarations) {
        if (decl.stmt.kind === 'state')
            stateDecls.push(decl.stmt);
        if (decl.stmt.kind === 'computed')
            computedDecls.push(decl.stmt);
        if (decl.stmt.kind === 'expr')
            exprDecls.push(decl.stmt);
    }
    const stateNames = new Set(stateDecls.map(s => s.name));
    const ctx = { stateNames };
    const paramNames = component.params.map(param => param.name);
    const paramLine = paramNames.length > 0 ? `var {${paramNames.join(',')}}=props;` : '';
    const stateLines = stateDecls.map(state => {
        const setter = setterName(state.name);
        const initializer = exprToJs(state.initializer.expr, ctx, false);
        return `var[${state.name},${setter}]=React.useState(${initializer});`;
    });
    const computedLines = computedDecls.map(comp => `var ${comp.name}=${exprToJs(comp.body.expr, ctx, false)};`);
    const exprLines = exprDecls.map(exprStmt => `${exprToJs(exprStmt.expr.expr, ctx, false)};`);
    const returnExpr = component.body.returnExpr ? layoutExprToJsx(component.body.returnExpr.expr, ctx, false) : 'null';
    const lines = [
        `function ${component.name}(props){`,
        paramLine,
        ...stateLines,
        ...computedLines,
        ...exprLines,
        `return ${returnExpr}`,
        '}',
    ].filter(Boolean);
    return lines.join('\n');
}
function layoutExprToJsx(expr, ctx, wrap = true) {
    if (expr.kind === 'layoutTag')
        return layoutTagToJsx(expr.tagName, expr.utilities, expr.children, ctx);
    return wrap ? `{${exprToJs(expr, ctx, false)}}` : exprToJs(expr, ctx, false);
}
function layoutTagToJsx(tagName, utilities, children, ctx) {
    const element = mapElement(tagName);
    const className = classNameExpression(utilities, ctx);
    const motionStyle = animationStyleExpression(utilities, ctx);
    const eventAttrs = eventAttributes(utilities, ctx);
    const contentExpr = utilityValueByKey(utilities, 'content');
    const titleExpr = utilityValueByKey(utilities, 'title');
    const hrefExpr = utilityValueByKey(utilities, 'to') || utilityValueByKey(utilities, 'href');
    const targetExpr = utilityValueByKey(utilities, 'target');
    const srcExpr = utilityValueByKey(utilities, 'src');
    const altExpr = utilityValueByKey(utilities, 'alt');
    const iconExpr = utilityValueByKey(utilities, 'icon');
    const customProps = customComponentProps(tagName, utilities, ctx);
    const childJsx = children.map(child => layoutExprToJsx(child.expr, ctx)).join('');
    const classAttr = className ? ` className={${className}}` : '';
    const styleAttr = motionStyle ? ` style={${motionStyle}}` : '';
    const titleAttr = titleExpr ? ` data-title={${valueToJs(titleExpr, ctx, false)}}` : '';
    const hrefAttr = hrefExpr ? ` href={${valueToJs(hrefExpr, ctx, false)}}` : '';
    const targetAttr = targetExpr ? ` target={${valueToJs(targetExpr, ctx, false)}}` : '';
    const srcAttr = srcExpr ? ` src={${valueToJs(srcExpr, ctx, false)}}` : '';
    const altAttr = altExpr ? ` alt={${valueToJs(altExpr, ctx, false)}}` : '';
    const propsAttr = customProps.length > 0 ? ` ${customProps.join(' ')}` : '';
    const eventsAttr = eventAttrs.length > 0 ? ` ${eventAttrs.join(' ')}` : '';
    if (tagName === 'Image') {
        return `<img${classAttr}${styleAttr}${eventsAttr}${srcAttr}${altAttr}${titleAttr}/>`;
    }
    if (tagName === 'Icon') {
        const iconBody = iconExpr ? `{ig(${valueToJs(iconExpr, ctx, false)})}` : '{"\\u2022"}';
        return `<span${classAttr}${styleAttr}${eventsAttr}${titleAttr}>${iconBody}</span>`;
    }
    if (tagName === 'Text') {
        const textBody = contentExpr ? `{${valueToJs(contentExpr, ctx, false)}}` : childJsx;
        return `<${element}${classAttr}${styleAttr}${eventsAttr}${titleAttr}>${textBody}</${element}>`;
    }
    if (tagName === 'Link') {
        const linkBody = contentExpr ? `{${valueToJs(contentExpr, ctx, false)}}` : childJsx;
        return `<a${classAttr}${styleAttr}${eventsAttr}${hrefAttr}${targetAttr}${titleAttr}>${linkBody}</a>`;
    }
    if (!BUILTIN_TAGS.has(tagName) && /^[A-Z]/.test(tagName)) {
        return `<${tagName}${propsAttr}${classAttr}${styleAttr}${eventsAttr}>${childJsx}</${tagName}>`;
    }
    return `<${element}${classAttr}${styleAttr}${eventsAttr}${hrefAttr}${targetAttr}${srcAttr}${altAttr}${titleAttr}>${childJsx}</${element}>`;
}
function customComponentProps(tagName, utilities, ctx) {
    if (BUILTIN_TAGS.has(tagName))
        return [];
    if (!/^[A-Z]/.test(tagName))
        return [];
    const stylingKeys = new Set(['bg', 'color', 'border_color', 'pad', 'pad_x', 'pad_y', 'margin', 'margin_x', 'margin_y', 'gap', 'gap_x', 'gap_y', 'rounded', 'border', 'opacity', 'font', 'weight', 'style', 'flex', 'align', 'justify', 'width', 'height', 'max_width', 'shadow', 'overflow', 'animate', 'duration', 'delay', 'content', 'title', 'src', 'alt', 'icon', 'to', 'href', 'target']);
    const ignored = new Set(['content', 'title', 'on_click', 'on_change', 'on_key_down', 'href', 'to', 'target', 'src', 'alt', 'icon', 'animate', 'duration', 'delay']);
    return utilities
        .filter(util => !ignored.has(util.key))
        .map(util => {
        if (util.value.kind === 'static' && !stylingKeys.has(util.key) && /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(util.value.value)) {
            if (ctx.stateNames.has(util.value.value)) {
                return `${util.key}={${setterName(util.value.value)}}`;
            }
            return `${util.key}={${util.value.value}}`;
        }
        return `${util.key}={${valueToJs(util.value, ctx, false)}}`;
    });
}
function eventAttributes(utilities, ctx) {
    const attrs = [];
    for (const util of utilities) {
        if (!util.key.startsWith('on_'))
            continue;
        if (util.key === 'on_click')
            attrs.push(`onClick={${eventHandlerJs(util.value, ctx)}}`);
        if (util.key === 'on_change')
            attrs.push(`onChange={${eventHandlerJs(util.value, ctx)}}`);
        if (util.key === 'on_key_down')
            attrs.push(`onKeyDown={${eventHandlerJs(util.value, ctx)}}`);
    }
    return attrs;
}
function eventHandlerJs(value, ctx) {
    if (value.kind === 'dynamic') {
        if (value.expr.expr.kind === 'block') {
            return `()=>${blockToJs(value.expr.expr, ctx)}`;
        }
        return `()=>(${exprToJs(value.expr.expr, ctx, false)})`;
    }
    return '()=>{}';
}
function utilityValueByKey(utilities, key) {
    const util = utilities.find(u => u.key === key);
    return util ? util.value : null;
}
function classNameExpression(utilities, ctx) {
    const staticClasses = [];
    const dynamicClasses = [];
    for (const util of utilities) {
        if (util.key.startsWith('on_'))
            continue;
        if (util.key === 'content' || util.key === 'title')
            continue;
        if (util.key === 'href' || util.key === 'to' || util.key === 'target' || util.key === 'src' || util.key === 'alt' || util.key === 'icon')
            continue;
        if (util.key === 'animate' || util.key === 'duration' || util.key === 'delay')
            continue;
        collectUtilityClasses(util.key, util.value, '', staticClasses, dynamicClasses, ctx);
    }
    const parts = [];
    if (staticClasses.length > 0)
        parts.push(JSON.stringify(staticClasses.join(' ')));
    parts.push(...dynamicClasses);
    if (parts.length === 0)
        return null;
    return `[${parts.join(',')}].filter(Boolean).join(' ')`;
}
function animationStyleExpression(utilities, ctx) {
    const animateValue = utilityValueByKey(utilities, 'animate');
    if (!animateValue)
        return null;
    const durationValue = utilityValueByKey(utilities, 'duration');
    const delayValue = utilityValueByKey(utilities, 'delay');
    const nameExpr = valueToJs(animateValue, ctx, false);
    const durationExpr = durationValue ? valueToJs(durationValue, ctx, false) : '600';
    const delayExpr = delayValue ? valueToJs(delayValue, ctx, false) : '0';
    return `ms({name:${nameExpr},ms:${durationExpr},d:${delayExpr}})`;
}
function collectUtilityClasses(key, value, pseudoPrefix, staticClasses, dynamicClasses, ctx) {
    if (value.kind === 'static') {
        const cls = classForUtility(key, value.value, pseudoPrefix);
        if (cls)
            staticClasses.push(cls);
        return;
    }
    if (value.kind === 'dynamic') {
        const dynamic = dynamicClassExpression(key, value.expr.expr, pseudoPrefix, ctx);
        if (dynamic)
            dynamicClasses.push(dynamic);
        return;
    }
    if (value.kind === 'nested') {
        const nextPrefix = `${pseudoPrefix}${key}:`;
        collectUtilityClasses(value.key, value.value, nextPrefix, staticClasses, dynamicClasses, ctx);
        return;
    }
    for (const bp of value.breakpoints) {
        collectUtilityClasses(key, bp.value, pseudoPrefix, staticClasses, dynamicClasses, ctx);
    }
}
function dynamicClassExpression(key, expr, pseudoPrefix, ctx) {
    const valueExpr = utilityExprToJs(expr, ctx);
    const prefix = classPrefix(key);
    if (!prefix)
        return null;
    return `((${valueExpr})?\`${pseudoPrefix}${prefix}\${${valueExpr}}\`:'')`;
}
function classPrefix(key) {
    if (key === 'bg')
        return 'bg-';
    if (key === 'color')
        return 'text-';
    if (key === 'border_color')
        return 'border-';
    return null;
}
function classForUtility(key, value, pseudoPrefix) {
    if (key === 'bg')
        return `${pseudoPrefix}bg-${value}`;
    if (key === 'color')
        return `${pseudoPrefix}text-${value}`;
    if (key === 'border_color')
        return `${pseudoPrefix}border-${value}`;
    if (key === 'pad')
        return `${pseudoPrefix}p-${value}`;
    if (key === 'pad_x')
        return `${pseudoPrefix}px-${value}`;
    if (key === 'pad_y')
        return `${pseudoPrefix}py-${value}`;
    if (key === 'margin')
        return `${pseudoPrefix}m-${value}`;
    if (key === 'margin_x')
        return `${pseudoPrefix}mx-${value}`;
    if (key === 'margin_y')
        return `${pseudoPrefix}my-${value}`;
    if (key === 'gap')
        return `${pseudoPrefix}gap-${value}`;
    if (key === 'gap_x')
        return `${pseudoPrefix}gap-x-${value}`;
    if (key === 'gap_y')
        return `${pseudoPrefix}gap-y-${value}`;
    if (key === 'rounded')
        return `${pseudoPrefix}rounded-${value}`;
    if (key === 'border')
        return value === '0' ? `${pseudoPrefix}border-0` : `${pseudoPrefix}border border-${value}`;
    if (key === 'opacity')
        return `${pseudoPrefix}opacity-${value}`;
    if (key === 'font')
        return `${pseudoPrefix}text-[${value}px]`;
    if (key === 'style')
        return value === 'italic' ? `${pseudoPrefix}italic` : null;
    if (key === 'weight')
        return `${pseudoPrefix}${fontWeightClass(value)}`;
    if (key === 'flex')
        return value.startsWith('row') ? `${pseudoPrefix}flex flex-${value}` : `${pseudoPrefix}flex flex-${value}`;
    if (key === 'align')
        return `${pseudoPrefix}${alignClass(value)}`;
    if (key === 'justify')
        return `${pseudoPrefix}${justifyClass(value)}`;
    if (key === 'width')
        return value === 'full' || value === 'auto' ? `${pseudoPrefix}w-${value}` : `${pseudoPrefix}w-[${value}px]`;
    if (key === 'height')
        return value === 'full' || value === 'auto' ? `${pseudoPrefix}h-${value}` : `${pseudoPrefix}h-[${value}px]`;
    if (key === 'max_width')
        return value === 'full' ? `${pseudoPrefix}max-w-full` : `${pseudoPrefix}max-w-[${value}px]`;
    if (key === 'margin_x')
        return value === 'auto' ? `${pseudoPrefix}mx-auto` : `${pseudoPrefix}mx-[${value}px]`;
    if (key === 'shadow')
        return `${pseudoPrefix}shadow-${value}`;
    if (key === 'overflow')
        return `${pseudoPrefix}overflow-${value}`;
    return null;
}
function fontWeightClass(value) {
    if (value === 'thin')
        return 'font-thin';
    if (value === 'light')
        return 'font-light';
    if (value === 'normal')
        return 'font-normal';
    if (value === 'medium')
        return 'font-medium';
    if (value === 'semibold')
        return 'font-semibold';
    if (value === 'bold')
        return 'font-bold';
    if (value === 'extrabold')
        return 'font-extrabold';
    return `font-${value}`;
}
function alignClass(value) {
    if (value === 'start')
        return 'items-start';
    if (value === 'end')
        return 'items-end';
    if (value === 'center')
        return 'items-center';
    if (value === 'stretch')
        return 'items-stretch';
    if (value === 'space_between')
        return 'items-stretch';
    if (value === 'space_around')
        return 'items-stretch';
    return 'items-start';
}
function justifyClass(value) {
    if (value === 'start')
        return 'justify-start';
    if (value === 'end')
        return 'justify-end';
    if (value === 'center')
        return 'justify-center';
    if (value === 'space_between')
        return 'justify-between';
    if (value === 'space_around')
        return 'justify-around';
    if (value === 'stretch')
        return 'justify-stretch';
    return 'justify-start';
}
function valueToJs(value, ctx, utilityMode) {
    if (value.kind === 'static') {
        if (/^\d+$/.test(value.value))
            return value.value;
        if (value.value === 'true' || value.value === 'false')
            return value.value;
        return JSON.stringify(value.value);
    }
    if (value.kind === 'dynamic') {
        return utilityMode ? utilityExprToJs(value.expr.expr, ctx) : exprToJs(value.expr.expr, ctx, false);
    }
    if (value.kind === 'nested')
        return valueToJs(value.value, ctx, utilityMode);
    if (value.breakpoints.length === 0)
        return "''";
    return valueToJs(value.breakpoints[0].value, ctx, utilityMode);
}
function utilityExprToJs(expr, ctx) {
    if (expr.kind === 'ident')
        return JSON.stringify(expr.name);
    if (expr.kind === 'if') {
        const cond = exprToJs(expr.condition.expr, ctx, false);
        const thenExpr = utilityExprToJs(expr.thenBranch.expr, ctx);
        const elseExpr = expr.elseBranch ? utilityExprToJs(expr.elseBranch.expr, ctx) : "''";
        return `(${cond}?${thenExpr}:${elseExpr})`;
    }
    if (expr.kind === 'block') {
        if (expr.tail)
            return utilityExprToJs(expr.tail.expr, ctx);
        return "''";
    }
    return exprToJs(expr, ctx, false);
}
function exprToJs(expr, ctx, inStatement) {
    if (expr.kind === 'literal') {
        if (expr.value.kind === 'string')
            return interpolatedStringToJs(expr.value.value);
        if (expr.value.kind === 'char')
            return JSON.stringify(expr.value.value);
        if (expr.value.kind === 'bool')
            return expr.value.value ? 'true' : 'false';
        if (expr.value.kind === 'int' || expr.value.kind === 'float')
            return String(expr.value.value);
        return "''";
    }
    if (expr.kind === 'array') {
        return `[${expr.elements.map(element => exprToJs(element.expr, ctx, false)).join(',')}]`;
    }
    if (expr.kind === 'ident')
        return safeIdent(expr.name);
    if (expr.kind === 'binary') {
        return `(${exprToJs(expr.left.expr, ctx, false)}${binaryOpToJs(expr.op)}${exprToJs(expr.right.expr, ctx, false)})`;
    }
    if (expr.kind === 'unary') {
        const op = expr.op === 'not' ? '!' : '-';
        return `(${op}${exprToJs(expr.operand.expr, ctx, false)})`;
    }
    if (expr.kind === 'if') {
        const cond = exprToJs(expr.condition.expr, ctx, false);
        const thenExpr = exprToJs(expr.thenBranch.expr, ctx, false);
        const elseExpr = expr.elseBranch ? exprToJs(expr.elseBranch.expr, ctx, false) : 'null';
        return `(${cond}?${thenExpr}:${elseExpr})`;
    }
    if (expr.kind === 'assignment') {
        return assignmentToJs(expr.target.expr, expr.op, expr.value.expr, ctx);
    }
    if (expr.kind === 'block') {
        const block = blockToJs(expr, ctx);
        if (inStatement)
            return block;
        return `(()=>${block})()`;
    }
    if (expr.kind === 'call') {
        const callee = exprToJs(expr.callee.expr, ctx, false);
        const args = expr.args.map(arg => exprToJs(arg.expr, ctx, false)).join(',');
        return `${callee}(${args})`;
    }
    if (expr.kind === 'fieldAccess') {
        return `${exprToJs(expr.target.expr, ctx, false)}.${safeIdent(expr.field)}`;
    }
    if (expr.kind === 'return') {
        if (!expr.value)
            return inStatement ? 'return;' : 'undefined';
        const value = exprToJs(expr.value.expr, ctx, false);
        return inStatement ? `return ${value};` : value;
    }
    if (expr.kind === 'layoutTag')
        return layoutTagToJsx(expr.tagName, expr.utilities, expr.children, ctx);
    if (expr.kind === 'methodCall')
        return `${exprToJs(expr.receiver.expr, ctx, false)}.${safeIdent(expr.method)}(${expr.args.map(arg => exprToJs(arg.expr, ctx, false)).join(',')})`;
    if (expr.kind === 'index')
        return `${exprToJs(expr.target.expr, ctx, false)}[${exprToJs(expr.index.expr, ctx, false)}]`;
    if (expr.kind === 'forLoop') {
        const loopBody = normalizeLoopBody(expr.body.expr, ctx);
        const loopCode = `for(const ${safeIdent(expr.pattern)} of ${exprToJs(expr.iterable.expr, ctx, false)})${loopBody}`;
        if (inStatement)
            return loopCode;
        return `(()=>{${loopCode};return null})()`;
    }
    if (expr.kind === 'whileLoop') {
        const loopBody = normalizeLoopBody(expr.body.expr, ctx);
        const loopCode = `while(${exprToJs(expr.condition.expr, ctx, false)})${loopBody}`;
        if (inStatement)
            return loopCode;
        return `(()=>{${loopCode};return null})()`;
    }
    if (expr.kind === 'loop') {
        const loopBody = normalizeLoopBody(expr.body.expr, ctx);
        const loopCode = `while(true)${loopBody}`;
        if (inStatement)
            return loopCode;
        return `(()=>{${loopCode};return null})()`;
    }
    if (expr.kind === 'match')
        return 'null';
    if (expr.kind === 'interpolation')
        return exprToJs(expr.expr.expr, ctx, false);
    if (expr.kind === 'try' || expr.kind === 'await' || expr.kind === 'typeCast')
        return exprToJs(expr.expr.expr, ctx, false);
    if (expr.kind === 'closure')
        return `(${expr.params.map(param => safeIdent(param.name)).join(',')})=>${exprToJs(expr.body.expr, ctx, false)}`;
    return 'null';
}
function normalizeLoopBody(expr, ctx) {
    if (expr.kind === 'block')
        return blockToJs(expr, ctx);
    return `{${exprToJs(expr, ctx, true)};}`;
}
function blockToJs(expr, ctx) {
    const lines = ['{'];
    const layoutStmts = [];
    for (const stmt of expr.stmts) {
        if (stmt.stmt.kind === 'let' && stmt.stmt.pattern.kind === 'ident') {
            const declKw = stmt.stmt.isMut ? 'let' : 'const';
            const name = safeIdent(stmt.stmt.pattern.name);
            if (stmt.stmt.initializer)
                lines.push(`${declKw} ${name}=${exprToJs(stmt.stmt.initializer.expr, ctx, false)};`);
            else
                lines.push(`${declKw} ${name};`);
        }
        if (stmt.stmt.kind === 'expr') {
            if (stmt.stmt.expr.expr.kind === 'layoutTag') {
                layoutStmts.push(layoutTagToJsx(stmt.stmt.expr.expr.tagName, stmt.stmt.expr.expr.utilities, stmt.stmt.expr.expr.children, ctx));
            }
            else {
                lines.push(`${exprToJs(stmt.stmt.expr.expr, ctx, true)};`);
            }
        }
    }
    if (expr.tail)
        lines.push(`return ${exprToJs(expr.tail.expr, ctx, false)};`);
    else if (layoutStmts.length === 1)
        lines.push(`return ${layoutStmts[0]};`);
    else if (layoutStmts.length > 1)
        lines.push(`return <React.Fragment>${layoutStmts.join('')}</React.Fragment>;`);
    lines.push('}');
    return lines.join('\n');
}
function assignmentToJs(target, op, value, ctx) {
    if (target.kind === 'ident' && ctx.stateNames.has(target.name)) {
        const setter = setterName(target.name);
        const rhs = exprToJs(value, ctx, false);
        if (op === 'assign')
            return `${setter}(${rhs})`;
        if (op === 'addAssign')
            return `${setter}(p=>p+(${rhs}))`;
        if (op === 'subAssign')
            return `${setter}(p=>p-(${rhs}))`;
        if (op === 'mulAssign')
            return `${setter}(p=>p*(${rhs}))`;
        if (op === 'divAssign')
            return `${setter}(p=>p/(${rhs}))`;
    }
    const lhs = exprToJs(target, ctx, false);
    const rhs = exprToJs(value, ctx, false);
    if (op === 'assign')
        return `${lhs}=${rhs}`;
    if (op === 'addAssign')
        return `${lhs}+=${rhs}`;
    if (op === 'subAssign')
        return `${lhs}-=${rhs}`;
    if (op === 'mulAssign')
        return `${lhs}*=${rhs}`;
    if (op === 'divAssign')
        return `${lhs}/=${rhs}`;
    return `${lhs}=${rhs}`;
}
function binaryOpToJs(op) {
    if (op === 'add')
        return '+';
    if (op === 'sub')
        return '-';
    if (op === 'mul')
        return '*';
    if (op === 'div')
        return '/';
    if (op === 'mod')
        return '%';
    if (op === 'eq')
        return '===';
    if (op === 'neq')
        return '!==';
    if (op === 'lt')
        return '<';
    if (op === 'gt')
        return '>';
    if (op === 'le')
        return '<=';
    if (op === 'ge')
        return '>=';
    if (op === 'and')
        return '&&';
    if (op === 'or')
        return '||';
    return '+';
}
function setterName(name) {
    return `set${name.charAt(0).toUpperCase()}${name.slice(1)}`;
}
function mapElement(tagName) {
    if (tagName === 'Window' || tagName === 'Container')
        return 'div';
    if (tagName === 'Text')
        return 'p';
    if (tagName === 'Button')
        return 'button';
    if (tagName === 'Divider')
        return 'hr';
    if (tagName === 'Link')
        return 'a';
    if (tagName === 'Image')
        return 'img';
    if (tagName === 'Icon')
        return 'span';
    if (/^[A-Z]/.test(tagName))
        return tagName;
    return tagName;
}
function interpolatedStringToJs(value) {
    if (!value.includes('{'))
        return JSON.stringify(value);
    const replaced = value.replace(/\{([A-Za-z_][A-Za-z0-9_]*)\}/g, '${$1}');
    const escaped = replaced.replace(/`/g, '\\`');
    return `\`${escaped}\``;
}
function safeIdent(value) {
    return value.replace(/[^A-Za-z0-9_$]/g, '_');
}
function toReactProp(key) {
    return key.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
}
//# sourceMappingURL=reactPreview.js.map