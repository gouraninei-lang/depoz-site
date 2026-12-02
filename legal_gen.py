import re, html, json, unicodedata
D=json.load(open('/tmp/legal.json'))
SOC=re.search(r"const SOCIETE = '([^']*)'",open('_legal_source.ts').read()).group(1)
GRAS=r'^(Ton compte|Tes demandes|Si tu es Depozeur[^:]*|Paiement|Crédit|Pièce d’identité des Depozeurs|Photo de profil|Position GPS|Photos des demandes|Données de compte|Factures|Selfie et pièce d’identité des Depozeurs|Nos prestataires|Garantie de dépôt|Mandat d’encaissement|Porte-monnaie|Réduction fidélité|Médiateur de la consommation|Droit applicable|Sur le site depozcolis\.fr)( :)'
def para(t):
    t=re.sub(r'(?<![@\w-])emails\b','e-mails',t); t=re.sub(r'(?<![@\w-])email\b','e-mail',t)
    t=t.replace('[NOM ET SITE DU MÉDIATEUR]','il sera indiqué ici avant l’ouverture du service.')
    out=[]
    for p in t.split('\n\n'):
        e=html.escape(p,quote=False)
        e=re.sub(GRAS,r'<strong>\1</strong>\2',e)
        e=e.replace('contact@depozcolis.fr','<a href="mailto:contact@depozcolis.fr">contact@depozcolis.fr</a>')
        e=e.replace('CNIL (cnil.fr)','CNIL (<a href="https://www.cnil.fr" rel="noopener">cnil.fr</a>)')
        out.append('<p>'+e+'</p>')
    return '\n'.join(out)
def ancre(t):
    a=unicodedata.normalize('NFD',t.lower()); a=''.join(c for c in a if unicodedata.category(c)!='Mn')
    return re.sub(r'[^a-z0-9]+','-',a).strip('-')[:40]
def page(slug,titre,desc,maj,intro,secs,sommaire=True,fin=''):
    s=f'<!-- {json.dumps({"titre":titre+" · Depoz","description":desc},ensure_ascii=False)} -->\n<section class="sec sec--serre"><div class="wrap"><article class="legal">\n<h1>{html.escape(titre)}</h1>\n<p class="maj">Dernière mise à jour : {maj}</p>\n'
    if intro: s+=intro+'\n'
    if sommaire and len(secs)>4:
        s+='<nav class="sommaire" aria-label="Sommaire"><ol>'+''.join(f'<li><a href="#{ancre(t)}">{html.escape(t)}</a></li>' for t,_ in secs)+'</ol></nav>\n'
    for t,x in secs: s+=f'<h2 id="{ancre(t)}">{html.escape(t)}</h2>\n{x}\n'
    s+=fin+'</article></div></section>\n'
    open(f'src/pages/{slug}.html','w').write(s)
S=lambda k:{x['titre']:x['texte'] for x in D[k]['sections']}
maj='2 décembre 2026'
m=S('mentions')
secs=[('Éditeur',f'Le site depozcolis.fr et l’application Depoz sont édités par {SOC}.\n\nDirecteur de la publication : Ilias Gouranine.'),
 ('Hébergement','Le site depozcolis.fr est hébergé par GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis.\n\nLes données de l’application et les inscriptions à la liste d’attente sont hébergées par Supabase Inc., sur des serveurs situés dans l’Union européenne.\n\nL’application sera distribuée via l’App Store (Apple) et Google Play (Google).'),
 ('À quoi sert Depoz',m['À quoi sert Depoz']),
 ('Marques citées',m['Marques citées'].replace('dans l’application','sur ce site et dans l’application')),
 ('Propriété intellectuelle','Le nom Depoz, son logo, ses textes, ses illustrations et l’interface du site et de l’application sont la propriété de l’éditeur. Toute reproduction sans autorisation est interdite.'),
 ('Cookies','Le site ne dépose aucun cookie et n’utilise aucun outil de mesure d’audience ni de suivi publicitaire.'),
 ('Contact','Pour toute question : contact@depozcolis.fr.')]
page('mentions-legales','Mentions légales','Mentions légales du site depozcolis.fr et de l’application Depoz : éditeur, hébergement, marques citées.',maj,'',[(t,para(x)) for t,x in secs],sommaire=False)
c=D['cgv']
page('conditions-vendeurs','Conditions générales des vendeurs','Conditions générales d’utilisation de Depoz pour les vendeurs : service, prix, annulation, garanties, réclamations.',c['maj'],'<p>Ces conditions s’appliquent à toute personne qui utilise l’application Depoz pour faire déposer ses colis. Elles sont acceptées dans l’application avant la première réservation.</p>',[(x['titre'],para(x['texte'])) for x in c['sections']])
c=D['livreurs']
page('conditions-depozeurs','Conditions des Depozeurs','Conditions d’utilisation de Depoz pour les Depozeurs, cotransporteurs : liberté, engagements, participation aux frais, usage occasionnel.',c['maj'],'<p>Ces conditions s’appliquent aux Depozeurs, les particuliers qui déposent des colis via Depoz en cotransportage. Elles sont acceptées dans l’application avant la première demande.</p>',[(x['titre'],para(x['texte'])) for x in c['sections']])
# Confidentialité : version du site actuel (plus complète), responsable = SOCIETE
old=open('/home/claude/depoz-site/confidentialite.html').read()
corps=re.search(r'<p class="maj">.*?</p>(.*?)</main>|<p class="maj">.*?</p>(.*)',old,re.S)
c2=re.search(r'<p class="maj">[^<]*</p>(.*?)(</div>\s*</main>|</main>|</div>\s*<footer|<footer)',old,re.S).group(1)
blocs=re.split(r'<h2>',c2)
intro=blocs[0].strip()
secs=[]
for b in blocs[1:]:
    t,corps=b.split('</h2>',1); corps=corps.strip()
    if t=='Responsable du traitement': corps=para(f'{SOC}.\n\nPour toute question, ou pour exercer tes droits : contact@depozcolis.fr.')
    corps=re.sub(r'(?<![@\w-])emails\b','e-mails',corps); corps=re.sub(r'(?<![@\w-])email\b','e-mail',corps)
    corps=re.sub(r'<p><strong>([^<]+)</strong> :',r'<p><strong>\1</strong> :',corps)
    secs.append((t,corps))
secs.insert(len(secs)-1 if secs[-1][0].startswith('Suppression') else len(secs),('Le site depozcolis.fr','<p>Le site ne dépose aucun cookie et n’utilise aucun outil de mesure d’audience. Le formulaire « Me prévenir » enregistre ton e-mail, ton code postal, ton choix (faire déposer tes colis ou devenir Depozeur), le nombre de colis que tu envoies si tu le précises, et la page depuis laquelle tu t’es inscrit. Ces données servent uniquement à te prévenir de l’ouverture et à choisir les premiers quartiers ouverts. Elles sont supprimées sur simple demande à <a href="mailto:contact@depozcolis.fr">contact@depozcolis.fr</a>.</p>'))
page('confidentialite','Politique de confidentialité','Quelles données l’application Depoz et le site depozcolis.fr collectent, pourquoi, qui y a accès, combien de temps elles sont gardées et quels sont tes droits.',maj,intro,secs)
# Suppression
old=open('/home/claude/depoz-site/suppression-compte.html').read()
c3=re.search(r'<p class="maj">[^<]*</p>(.*?)(</div>\s*</main>|</main>|</div>\s*<footer|<footer)',old,re.S).group(1)
c3=c3.replace('class="carte"','class="cadre" style="margin-top:28px"').replace('class="btn"','class="btn" style="margin-top:16px"')
c3=re.sub(r'(?<![@\w-])email\b','e-mail',c3)
open('src/pages/suppression-compte.html','w').write('<!-- '+json.dumps({"titre":"Supprimer ton compte · Depoz","description":"Comment supprimer ton compte Depoz et les données associées, depuis l’application ou par e-mail, et ce qui est conservé."},ensure_ascii=False)+' -->\n<section class="sec sec--serre"><div class="wrap"><article class="legal">\n<h1>Supprimer ton compte Depoz</h1>\n<p class="maj">Dernière mise à jour : '+maj+'</p>\n'+c3.strip()+'\n</article></div></section>\n')
print('ok')
