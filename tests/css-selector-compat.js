const c=require('cheerio'),a=require('node:assert/strict');
const $=c.load('<main><ul><li class="one">A</li><li class="two">B</li></ul><a href="/demo">X</a></main>');
for(const [s,n] of [['li',2],['li.one',1],['ul > li:nth-child(2)',1],['a[href^="/"]',1],['li:not(.one)',1],['main:has(li.two)',1],['li:contains(B)',1],['li + li',1],['li:first',1],['li:eq(1)',1]]) a.equal($(s).length,n,s);
console.log('10 selector smoke checks PASS');
