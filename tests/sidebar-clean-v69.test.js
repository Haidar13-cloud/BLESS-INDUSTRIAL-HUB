"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..");
const read=(name)=>fs.readFileSync(path.join(root,"public",name),"utf8");

test("Admin and customer sidebars use the same text-only menu appearance",()=>{
 const markup=read("final-ui.js"),css=read("sidebar-clean-v69.css"),html=read("index.html");
 assert.match(markup,/class="bf-admin-nav-scroll"/);
 assert.match(markup,/\$\{menu\.map\(\(\[key,label,icon\]\)=>`<button/);
 assert.doesNotMatch(markup,/\$\{blIcon\(icon,18\)\}/);
 assert.match(markup,/<span>\$\{esc\(label\)\}<\/span><\/button>/);
 assert.match(markup,/blIcon\('user',28\)/, "Account avatar is retained");
 assert.match(markup,/blIcon\('logout',18\)/, "Logout icon is retained, matching customer");
 assert.match(markup,/aria-current="page"/);
 assert.match(css,/\.bl-account-sidebar > a[\s\S]*?\.bf-admin-screen \.bf-admin-side \.bf-admin-nav-scroll > button/);
 assert.match(css,/background: #173858 !important/);
 assert.match(css,/box-shadow: none !important/);
 assert.match(css,/\.bf-admin-nav-scroll > button > svg \{ display: none !important/);
 assert.match(html,/sidebar-clean-v69\.css\?v=69/);
 assert.ok(html.indexOf("sidebar-clean-v69.css")>html.indexOf("logout-v66.css"), "Loaded last to override old navigation styles");
});
