# Bani pe Roți

Calculator static în limba română pentru estimarea costului total al unei mașini. Nu are framework, server sau servicii plătite. Datele rămân în browser până când utilizatorul copiază un link care le include.

Calculatorul permite selectarea RON, EUR, GBP și USD. Valorile introduse și rezultatele se convertesc între monede folosind cursurile de referință Frankfurter/BCE, actualizate zilnic în zilele lucrătoare și memorate local pentru folosire ulterioară. Cursurile de referință sunt orientative și pot diferi de cursul băncii sau al furnizorului de energie. API-ul de curs este singurul serviciu extern apelat de calculator; cererea conține codurile monetare, nu valorile completate de utilizator.

## Instalare pe laptop

Site-ul poate fi instalat ca aplicație web (PWA), fără App Store sau fișier de instalare. Din Safari pe macOS Sonoma 14 sau mai nou: deschide site-ul, apoi **File → Add to Dock**. În Chrome: **⋮ → Cast, save and share → Install page as app**. Butonul **Instalează pe laptop** din pagină arată aceste instrucțiuni sau pornește instalarea Chrome atunci când browserul o oferă. [Instrucțiunile Apple](https://support.apple.com/en-gb/104996) · [Instrucțiunile Chrome](https://support.google.com/chrome/answer/9658361)

Prima deschidere trebuie făcută online, ca fișierele și cursurile valutare să fie memorate. Calculatorul poate apoi deschide interfața din cache fără internet; cursurile valutare sunt cele mai recente cursuri memorate până când revine conexiunea.

## Publicare: GitHub + Cloudflare Pages

Codul poate sta într-un repository GitHub, iar site-ul poate fi livrat gratuit prin Cloudflare Pages, conectat la acel repository. GitHub Pages spune că nu este destinat găzduirii gratuite a unui business online; pentru un proiect pe care intenționezi să-l monetizezi, păstrează GitHub ca sursă de cod și folosește un host static separat.

1. Creează un repository nou pe GitHub și încarcă toate fișierele din acest folder. Pentru instalarea PWA sunt necesare `manifest.webmanifest`, `service-worker.js` și iconițele PNG/SVG.
2. Deschide Cloudflare Pages și alege **Create a project → Connect to Git**.
3. Conectează GitHub și selectează repository-ul.
4. Pentru un site static fără proces de build, lasă **Build command** gol și setează **Build output directory** la `/` sau `.` (directorul care conține `index.html`).
5. Apasă **Save and Deploy**. Cloudflare îți va da o adresă `*.pages.dev`; modificările împinse în GitHub se publică automat.

Planul gratuit Cloudflare Pages permite până la 500 de build-uri pe lună și 20.000 de fișiere pentru un site static. Proiectul nu folosește Pages Functions. [Limitele oficiale Pages](https://developers.cloudflare.com/pages/platform/limits/)

## Reclame: ce e pregătit și ce trebuie făcut

Nu există cod publicitar activ în versiunea aceasta. Nu introduce scripturi de reclame înainte ca site-ul să fie public, să aibă conținut original suficient și să treacă verificarea rețelei publicitare.

Pentru Google AdSense, procesul tipic este:

1. Aplici la AdSense și adaugi site-ul. Google verifică dacă deții site-ul și dacă respectă politicile programului; acceptarea nu este garantată. Site-ul trebuie să aibă conținut original de calitate. [Cerințele oficiale](https://support.google.com/adsense/answer/9724)
2. După aprobare, pui codul de verificare AdSense în `<head>` din `index.html` și adaugi blocuri `<ins class="adsbygoogle">` în locurile publicitare desemnate.
3. Creezi `ads.txt` la rădăcina site-ului folosind exact linia oferită de AdSense pentru publisher ID-ul tău. Nu copia ID-uri de exemplu.
4. Pentru vizitatorii din România/SEE, configurezi un CMP certificat de Google și colectezi consimțământul cerut înainte de publicitatea personalizată.
5. Actualizezi pagina de confidențialitate cu operatorul real, contactul, furnizorii publicitari și explicațiile de prelucrare înainte să pornești reclamele.

AdSense cere conținut original de calitate și trafic real. Reclamele nu înseamnă venit garantat: contează numărul vizitelor, țările vizitatorilor, acceptarea site-ului și interacțiunile valide. Google cere un domeniu standard și precizează că subdomeniile sunt permise doar pe platforme partenere precum Blogger. Asta înseamnă că adresa gratuită `*.pages.dev` nu este potrivită pentru înscrierea directă la AdSense; pentru acest plan va trebui, cel mai probabil, un domeniu propriu, care costă anual. [Regulile Google pentru URL-ul site-ului](https://support.google.com/adsense/answer/2784438)

Dacă titularul contului AdSense are sub 18 ani, Google cere ca părintele/tutorele să aplice cu propriul cont.

## Limitări intenționate

- Valorile RCA, taxe, combustibil și service sunt introduse de utilizator; calculatorul nu publică tarife oficiale și nu furnizează cotații.
- Salvarile se fac numai în `localStorage` pe dispozitivul utilizatorului.
- Linkul de distribuire conține cifrele calculului în parametrii URL.
- Nu sunt active analytics, reclame sau backend.
