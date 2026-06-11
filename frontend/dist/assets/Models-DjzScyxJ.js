import{c as r,j as e,b as t,m as a,C as c,B as i}from"./index-3AblknvU.js";import{P as l}from"./plus-usQ9zBbM.js";/**
 * @license lucide-react v0.383.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const x=r("GitMerge",[["circle",{cx:"18",cy:"18",r:"3",key:"1xkwt0"}],["circle",{cx:"6",cy:"6",r:"3",key:"1lh9wr"}],["path",{d:"M6 21V9a9 9 0 0 0 9 9",key:"7kw0sc"}]]);/**
 * @license lucide-react v0.383.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const d=r("Network",[["rect",{x:"16",y:"16",width:"6",height:"6",rx:"1",key:"4q2zg0"}],["rect",{x:"2",y:"16",width:"6",height:"6",rx:"1",key:"8cvhb9"}],["rect",{x:"9",y:"2",width:"6",height:"6",rx:"1",key:"1egb70"}],["path",{d:"M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3",key:"1jsf9p"}],["path",{d:"M12 12V8",key:"2874zd"}]]);/**
 * @license lucide-react v0.383.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const o=r("RotateCcw",[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",key:"1357e3"}],["path",{d:"M3 3v5h5",key:"1xhq8a"}]]);function m(){return e.jsxs("div",{className:"p-5 flex flex-col gap-4 max-w-6xl",children:[e.jsxs("div",{className:"flex items-center justify-between",children:[e.jsx("h1",{className:"text-base font-medium",style:{color:"var(--text-primary)"},children:"Model Registry"}),e.jsxs(t,{accent:!0,children:[e.jsx(l,{size:13})," Registrar versão"]})]}),e.jsx("div",{className:"grid grid-cols-2 gap-3",children:a.map(s=>e.jsxs(c,{children:[e.jsxs("div",{className:"flex items-center justify-between mb-2",children:[e.jsx("span",{className:"font-medium text-sm",style:{color:"var(--text-primary)"},children:s.name}),e.jsx(i,{status:s.stage,children:s.stage})]}),e.jsxs("div",{className:"mono text-xs mb-3",style:{color:"var(--text-muted)"},children:[s.version," · ",s.framework," · pipeline: ",s.pipeline]}),e.jsxs("div",{className:"flex gap-5 mb-4",children:[e.jsxs("div",{children:[e.jsx("div",{className:"text-xs mb-0.5",style:{color:"var(--text-muted)"},children:"accuracy"}),e.jsx("div",{className:"mono text-lg font-medium",style:{color:"var(--text-primary)"},children:s.accuracy.toFixed(3)})]}),e.jsxs("div",{children:[e.jsx("div",{className:"text-xs mb-0.5",style:{color:"var(--text-muted)"},children:"f1-score"}),e.jsx("div",{className:"mono text-lg font-medium",style:{color:"var(--text-primary)"},children:s.f1.toFixed(3)})]})]}),e.jsxs("div",{className:"flex gap-2 flex-wrap",children:[e.jsxs(t,{children:[e.jsx(d,{size:13})," lineage"]}),s.stage==="staging"&&e.jsxs(t,{accent:!0,children:[e.jsx(x,{size:13})," → produção"]}),e.jsxs(t,{children:[e.jsx(o,{size:13})," rollback"]})]})]},s.id))})]})}export{m as default};
