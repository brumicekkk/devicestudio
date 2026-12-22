# Device Studio 8 · Duo

Pět interaktivních telefonů, dvě místa v jedné místnosti. Každý účastník si zvolí svůj model. Zprávy a hlasové hovory fungují přes web bez telefonního čísla.

<p>
<img src="docs/mobil.png" width="30%" alt="Výběr telefonu na mobilu">
<img src="docs/foto.png" width="30%" alt="Porovnání fotoaparátů">
<img src="docs/vivo.png" width="30%" alt="Objektivy Vivo X200 Ultra">
</p>

## Nasazení na Vercel

1. Rozbal ZIP a dej **jeho obsah** do vlastního repozitáře na GitHubu. V kořeni mají být vedle sebe složky `api`, `public`, `docs` a soubory `package.json`, `vercel.json` a `README.md`. Přihlašovací údaje do repozitáře nepatří.
2. Na [Vercelu](https://vercel.com/new) importuj repozitář. Ponech kořen projektu, vyber **Other** a nepřidávej vlastní sestavovací příkaz. Výstupní složku `public` nastavuje vercel.json. Spusť **Deploy**. Bez připojené databáze půjde zatím používat simulátor a místní chat.
3. Připoj k projektu [Upstash Redis](https://vercel.com/marketplace/upstash). Ve Vercelu otevři **Settings → Environment Variables**. Pro prostředí **Production** ověř, že máš jednu kompletní dvojici proměnných z následující tabulky. Při ručním nastavení zkopíruj z konzole Upstash HTTPS adresu REST API a token s právem zápisu.
4. V **Deployments** u svého nasazení zvol **Redeploy**. Použij produkční adresu přes HTTPS. Kamarád musí mít přístup na tutéž adresu. Pro první test otevři běžné okno a druhé anonymní okno, případně dva různé telefony.

| Co potřebuje server | Standardní název | Podporovaná alternativa |
| --- | --- | --- |
| URL rozhraní REST | `UPSTASH_REDIS_REST_URL` | `KV_REST_API_URL` |
| Token pro čtení a zápis | `UPSTASH_REDIS_REST_TOKEN` | `KV_REST_API_TOKEN` |

Použij pouze jednu sadu. Adresa začíná `https://`. Token pro čtení nestačí. Klíče patří pouze do proměnných na serveru. Po každé změně proměnných nasaď projekt znovu.

## Jak si napsat a zavolat

1. Na prvním zařízení klepni nahoře na **Duo**, vyber třeba Xiaomi 14 a stiskni **Vytvořit pozvánku**.
2. Zkopíruj celý odkaz včetně části za znakem # a pošli ho soukromě kamarádovi. Kdo se jím jako první připojí, obsadí druhé místo.
3. Na druhém zařízení otevřete odkaz v běžném prohlížeči, vyberte třeba Vivo X200 Ultra a klepněte na **Připojit se**.
4. Jakmile vidíš **Připojeno**, napiš zprávu nebo klepni na zelené sluchátko. Volající povolí mikrofon při vytáčení, druhý účastník až po přijetí hovoru. Při hovoru můžeš vypnout mikrofon nebo zavěsit. Když prohlížeč pozastaví zvuk, klepni na tlačítko reproduktoru.
5. Křížkem zavřeš okno a zůstaneš v místnosti. K hovoru nebo zprávám se vrátíš přes **Duo**, případně přes Zprávy nebo Telefon na přiřazeném modelu. Přes **…** v chatu změníš model bez ztráty zpráv. Stejný model můžete mít oba.
6. Přes **… → Ukončit místnost pro oba** a druhé potvrzení ji smažeš. Jinak vyprší 24 hodin po založení. Přístup zůstává v této kartě prohlížeče i po obnovení. Po zavření karty může být nutné vytvořit novou místnost.

Při čekání na hovor mějte stránku otevřenou v popředí. Web neumí systémové vyzvánění po zavření prohlížeče ani volání přes mobilního operátora. Běžné zprávy se během otevřeného chatu načítají přibližně po dvou sekundách.

## Když hovor zvoní, ale nespojí se

Nejdřív povol mikrofon v systému i v prohlížeči. Zkontroluj, že jste oba na HTTPS. Zkus hovor na stejné Wi-Fi a potom přes mobilní data. Pokud na některých sítích selhává, může být potřeba [server TURN](https://webrtc.org/getting-started/turn-server), který přepošle zvuk mezi účastníky. Vercel ani Redis tuto práci nedělají.

| Volitelná proměnná ve Vercelu | Význam |
| --- | --- |
| `STUN_URL` | Výchozí hodnota je `stun:stun.l.google.com:19302`. |
| `TURN_URL` | Jedna nebo více adres oddělených čárkami, třeba `turn:relay.example.org:3478?transport=udp,turns:relay.example.org:5349?transport=tcp`. Nahraď je adresami své služby. |
| `TURN_SECRET` | Sdílené tajemství serveru s podporou TURN REST, například coturn s volbou `use-auth-secret` a odpovídajícím `static-auth-secret`. |

Pro TURN nastav obě proměnné a znovu nasaď projekt. Server vydává hodinové přihlašovací údaje. Běžné statické heslo uživatele TURN sem nepatří.

## Fotoaparáty, 3D a mobil

- Klepnutím na druhý model se na něj přepneš. Dalším klepnutím na aktivní model otevřeš výběr. Tlačítko mezi modely ukáže oba vedle sebe. **Focus** zvětší obrazovku.
- **Cameras → A / B** zachytí stejnou scénu, výřez a přiblížení aktuálního telefonu pro oba modely. Při zobrazení obou se bere telefon A. Posuvníkem porovnáš výsledky. Oba snímky najdeš v simulovaných galeriích a můžeš si je stáhnout. Výstup testu je 1200 × 1600 px, JPEG s kvalitou 94 %. Barvy, sytost a kontrast jsou simulované. Scény jsou součástí webu. Nejde o měření skutečných senzorů.
- Normální režim Foto má při 3∶4 bez vodoznaku 780 × 1040 px a stejnou kompresi na všech telefonech. Jiné poměry stran a speciální režimy mohou rozměry změnit.
- **3D view → Lenses** otevře objektivy. U Viva zvol **Style** nebo ikonu palety a **Try four lenses · centre ZEISS**. Čtvrtá čočka je vlastní vizuální varianta. Výchozí rozložení a stažitelný GLB mají tři zadní fotoaparáty podle [Vivo](https://www.vivo.com.cn/vivo/X200Ultra).
- Simulované systémy a vnitřnosti jsou přibližné. Lokální zprávy, fotografie a data aplikací po obnovení stránky zmizí. Snímky z galerie se přes Duo automaticky nesdílejí.

## Skutečná svítilna

Otevři nasazenou stránku přímo v Chromu na Androidu. Nahoře zvol **LED → Use LED · A** nebo **B** a povol kameru. Výběr A/B určí, který model se rozsvítí současně s fyzickým telefonem. Přístup ukončíš přes **LED off**, změnou modelu nebo skrytím stránky. Během ovládání LED se obraz z kamery neukládá ani neodesílá.

| Hlášení | Co zkontrolovat |
| --- | --- |
| Camera API blocked | Otevři adresu HTTPS mimo náhled souboru nebo vestavěný prohlížeč aplikace. |
| NotAllowedError | Povol fotoaparát pro Chrome v Androidu a také pro web v nastavení Chromu. |
| NotReadableError | Ukonči ostatní aplikace, které právě používají kameru. |
| unsupported / unavailable | Zadní kamery neposkytly funkční přepínač LED. I s povolenou kamerou může tuto funkci blokovat prohlížeč nebo ovladač. |
| LED requested | Prohlížeč přijal požadavek bez potvrzení stavu. Zkontroluj fyzickou LED a po testu ji vypni. |

Tlačítko **Light** u modelu ovládá jen simulaci. Bílá obrazovka se zapne pouze samostatnou volbou **Use screen light**.

## Provoz a soukromí

- V jedné místnosti jsou dvě místa. Kdokoli s přístupem k webu může založit další místnost. Pro osobní provoz omez přístup na úrovni hostingu a sleduj spotřebu Vercelu, Upstash a případného TURN. Otevřený chat pravidelně volá API.
- Zprávy a údaje pro navázání hovoru šifruje prohlížeč pomocí AES-GCM. Klíč cestuje ve fragmentu pozvánky. Redis drží posledních 100 událostí včetně signalizace. Server zná identifikátory místností, modely, časy a stav připojení. Hlas přenáší WebRTC. Hovor se nenahrává. Přímé spojení může druhé straně odhalit síťovou adresu.
- Projekt je osobní prototyp bez ověřování totožnosti. Nesdílej veřejně odkaz k místnosti, přístupové údaje ani citlivý obsah.

## Struktura projektu

- `api/room.js` obsluhuje vytvoření místnosti, připojení, zprávy, časové limity a nastavení hovorů.
- `public/duo.js` obsahuje chat a WebRTC. `public/controller.js` řídí ovládání a načítání 3D modelů. `public/studio.js` obsahuje simulované aplikace a vykreslování.
- `public/assets` obsahuje komprimované modely GLB, fotografie a fonty. Při náhradě souborů změň i název a odkaz ve skriptu nebo CSS kvůli dlouhodobé mezipaměti.
- Pro lokální vývoj použij v kořeni projektu `vercel dev` s nastavenými serverovými proměnnými. Samostatný soubor Device-Studio-8.html určený pro offline použití obsahuje celý simulátor a místní chat. Online režim vyžaduje API.
