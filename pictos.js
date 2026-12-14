/* Pictos des mimes : icônes Lucide (licence ISC, https://lucide.dev), trait fin, couleur héritée */
window.PICTOS = {
 "douche": "<path d=\"m4 4 2.5 2.5\" /> <path d=\"M13.5 6.5a4.95 4.95 0 0 0-7 7\" /> <path d=\"M15 5 5 15\" /> <path d=\"M14 17v.01\" /> <path d=\"M10 16v.01\" /> <path d=\"M13 13v.01\" /> <path d=\"M16 10v.01\" /> <path d=\"M11 20v.01\" /> <path d=\"M17 14v.01\" /> <path d=\"M20 11v.01\" />",
 "bain": "<path d=\"M10 4 8 6\" /> <path d=\"M17 19v2\" /> <path d=\"M2 12h20\" /> <path d=\"M7 19v2\" /> <path d=\"M9 5 7.621 3.621A2.121 2.121 0 0 0 4 5v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5\" />",
 "vaisselle": "<path d=\"M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2\" /> <path d=\"M7 2v20\" /> <path d=\"M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2zm0 0v7\" />",
 "lessive": "<path d=\"M3 6h3\" /> <path d=\"M17 6h.01\" /> <rect width=\"18\" height=\"20\" x=\"3\" y=\"2\" rx=\"2\" /> <circle cx=\"12\" cy=\"13\" r=\"5\" /> <path d=\"M12 18a2.5 2.5 0 0 0 0-5 2.5 2.5 0 0 1 0-5\" />",
 "robinet": "<path d=\"M10.083 5.428 5.57 4.083a2 2 0 1 0 .001 3.834l4.512-1.345\" /> <path d=\"M12 8v3\" /> <path d=\"m13.917 5.428 4.511-1.345a2 2 0 1 1 0 3.834l-4.51-1.345\" /> <path d=\"M18 17v-4.006\" /> <path d=\"M22 11v8\" /> <path d=\"M22 12h-3a1 1 0 0 0-1 .994h-2.539a4 4 0 0 0-6.915-.012L7 13a5 5 0 0 0-5 5v1a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-1a1 1 0 0 1 .995-1l1.552.018a4 4 0 0 0 6.907 0L18 17a1 1 0 0 0 1 1h3\" /> <circle cx=\"12\" cy=\"6\" r=\"2\" />",
 "piscine": "<path d=\"m11 10-4 5\" /> <path d=\"M2 15q2.5 2 5 0t5 0 5 0 5 0\" /> <path d=\"M2 20q2.5 2 5 0t5 0 5 0 5 0\" /> <path d=\"M6 4s.17 4.706 5 6c.978.262 2.092.617 2.745 1C16.315 12.507 17 15 17 15\" /> <circle cx=\"14.914\" cy=\"6.414\" r=\"1\" fill=\"currentColor\" />",
 "dents": "<path d=\"M15 11c-2 2-4 2-6 4l-7 7\" /> <path d=\"m22 4-7.414 7.414-2-2A2 2 0 0 1 14 6c0-.512.196-1.024.586-1.414A2 2 0 0 1 16 4a2 2 0 0 1 3.262-1.552l2.152 2.138\" />"
};
window.picto = function (k, cls) { var p = window.PICTOS[k]; return p ? '<svg class="' + (cls || 'picto') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>' : ''; };
