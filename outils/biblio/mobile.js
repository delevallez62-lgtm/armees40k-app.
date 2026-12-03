/* ===== Téléphone : le texte ne sort plus des cadres =====
   Filet de sécurité global (CSS seul, aucune donnée touchée) : les mots/titres/boutons trop longs passent à la ligne
   au lieu de dépasser, les lignes à titre + bouton se replient, les boutons restent dans leur cadre. */
(function(){
if(window.__MOB)return;window.__MOB=1;
const st=document.createElement("style");st.id="mobcss";
st.textContent=`@media (max-width:700px){
b,strong,h1,h2,h3,h4,summary,label,small,.mu,.card,.bib-meta,button,.b{overflow-wrap:anywhere}
.gt b,.gt span,.gt small{overflow-wrap:anywhere!important;hyphens:auto;min-width:0}
.gt b{font-size:clamp(13px,4.1vw,16px)}
button,.b,label.b,select,input{max-width:100%;box-sizing:border-box}
button:not(.wza),.b{white-space:normal}
.card.row{flex-wrap:wrap;gap:6px}
.card.row>b{min-width:0;flex:1 1 120px}
.cmp-b>*{max-width:100%;box-sizing:border-box}
td .wza{min-width:26px;padding:0 4px}
td{overflow-wrap:anywhere}
table{max-width:100%}
img,video,canvas,svg{max-width:100%}
pre,code{white-space:pre-wrap;overflow-wrap:anywhere}
.ov .mb,.bib-ov .bib-top{min-width:0}
.ov .mb>*,.bib-ov .bib-top>*{min-width:0}
}`;
document.head.appendChild(st);
})();
