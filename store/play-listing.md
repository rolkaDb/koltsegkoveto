# Google Play bolti szövegek — Költségvető

Ez a fájl a Play Console-ba másolandó szövegeket tartalmazza. Frissítéskor
érdemes itt is átvezetni a változásokat, hogy egy helyen legyen a hivatalos
változat.

---

## Alkalmazás neve

*(max. 30 karakter)*

```
Költségvető
```

## Rövid leírás

*(max. 80 karakter — ez látszik a keresési találatoknál)*

```
Kiadás- és bevétel-követő fiók nélkül. Az adataid a telefonodon maradnak.
```

*(73 karakter)*

## Teljes leírás

*(max. 4000 karakter)*

```
A Költségvető egy egyszerű, magyar nyelvű alkalmazás a kiadásaid és bevételeid
nyilvántartására.

Nincs benne regisztráció, nincs mögötte szerver, és nem kér semmilyen adatot
rólad. Amit beírsz, az a telefonodon marad — és bármikor kimentheted egyetlen
fájlba.


MIT TUD

• Kiadások és bevételek rögzítése összeggel, kategóriával, megjegyzéssel és
  dátummal
• Havi egyenleg, bevétel-kiadás bontásban
• Kategóriánkénti összesítés sávdiagramokkal
• Éves összesítő: havi oszlopok, átlagos havi kiadás, összevetés az előző évvel
• Keresés a tételek között – például: mennyit költöttél idén a Tescóban?
• Havi keret, és ha kell, külön keret kategóriánként – jelez, mielőtt elfogy
• Megtakarítási célok: mennyit kell havonta félretenni, hogy határidőre meglegyen
• Ismétlődő tételek, amelyek maguktól létrejönnek
• Több pénznem kezelése kézzel megadott árfolyammal
• Nyolc színvilág és három háttérerősség


AMI KEDVET CSINÁL HOZZÁ

Sorozatszámláló, ami nem büntet: ha ma még nem írtál be semmit, a tegnapi
állásról számol tovább. „Ma nem költöttem" gombbal a takarékos napokat is
rögzítheted.


AZ ADATAID A TIÉD

Az alkalmazás egyetlen hálózati hívást sem tartalmaz. Nincs analitika, nincs
hirdetés, nincs követés.

A Profil képernyőn bármikor mentést készíthetsz: az alkalmazás egy fájlba írja
az összes adatodat, amit oda teszel, ahova szeretnél — a telefon tárhelyére,
e-mailbe, felhőbe. Ugyanezt a fájlt bármikor visszatöltheted, akár egy másik
készüléken. A tételeidet táblázatba (CSV) is kimentheted, hogy Excelben vagy
Google Táblázatokban tovább számolj velük.

Ha szeretnéd, alkalmazászárat is bekapcsolhatsz: megnyitáskor a telefon
ujjlenyomatát, arcfelismerését vagy PIN-kódját kéri, így más nem látja a
költéseidet.

Adatvédelmi tájékoztató:
https://rolkadb.github.io/koltsegveto-adatvedelem/
```

## Újdonságok (kiadási megjegyzés)

*(max. 500 karakter; most 449.)* Az első zárt tesztkiadáshoz (versionCode 4). A Play
Console-ban a kiadás létrehozásakor a „Kiadási megjegyzések” mezőbe kell
másolni, a nyelvi címkékkel együtt. A következő kiadásoknál ezt a szöveget a
változásokra kell cserélni.

```
<hu-HU>
Az első tesztverzió – köszönöm, hogy kipróbálod!
• Kiadások és bevételek kategóriákkal, keresés a tételek között
• Havi keret, kategóriánként is
• Megtakarítási célok határidővel
• Statisztika havi és éves nézetben
• Ismétlődő tételek, több pénznem
• Mentés fájlba, kimentés Excel-táblázatba
• Alkalmazászár ujjlenyomattal
Minden adat a telefonodon marad, az app nem küld adatot sehova.
Hibát vagy furcsaságot a rolkadb.apps@gmail.com címre írhatsz.
</hu-HU>
```

---

## Kategória és besorolás

| | |
|---|---|
| Kategória | Pénzügy |
| Tartalmi besorolás | Mindenki (nincs benne felhasználói tartalom, hirdetés, vásárlás) |
| Célközönség | Felnőttek |
| Hirdetéseket tartalmaz | Nem |
| Alkalmazáson belüli vásárlás | Nincs |

## Data safety űrlap

| Kérdés | Válasz |
|---|---|
| Gyűjt az app felhasználói adatot? | Nem |
| Oszt meg adatot harmadik féllel? | Nem |
| Titkosított a továbbítás? | Nem értelmezhető — nincs továbbítás |
| Kérhető az adatok törlése? | Igen — az app eltávolításával vagy az adatok törlésével |

A mentés funkció **nem** számít adatgyűjtésnek: az adat nem a fejlesztőhöz kerül,
hanem oda, ahova a felhasználó küldi. A Google útmutatója szerint a felhasználó
által kezdeményezett megosztás nem tartozik a bejelentendő körbe.

## Alkalmazás tartalma (App content) — űrlapválaszok

| Űrlap | Válasz |
|---|---|
| Adatvédelmi irányelvek | `https://rolkadb.github.io/koltsegveto-adatvedelem/` |
| Hozzáférés az alkalmazáshoz | Minden funkció elérhető bejelentkezés nélkül |
| Hirdetések | Nem tartalmaz |
| Tartalmi besorolás (IARC) | Kategória: *Segédprogram, termelékenység, kommunikáció vagy egyéb*; minden kérdésre **Nem** → várhatóan PEGI 3 |
| Célközönség | **18 év felett** (pénzügyi témájú; a „Családok” irányelvek így nem vonatkoznak rá) |
| Egészségügyi alkalmazás | Nem |
| **Pénzügyi funkciók** | **„Az alkalmazásom nem nyújt pénzügyi funkciókat”** |
| Kormányzati alkalmazás | Nem |

**Pénzügyi funkciók – miért ez a válasz:** az űrlap listája banki, hitel-,
fizetési, kereskedési és tanácsadási szolgáltatásokat sorol fel; kiadásnaplóra
vagy költségvetés-tervezőre nincs külön opció. A Költségvető nem kapcsolódik
bankhoz, nem mozgat pénzt, nem ad személyre szabott pénzügyi tanácsot – csak
azt tárolja a telefonon, amit a felhasználó beír. Ezt az űrlapot minden appnál
ki kell tölteni, akkor is, ha nincs pénzügyi funkció. Személyes fejlesztői
fiókkal is kiadható (szervezeti fiók csak pl. hitelappokhoz kell).

**Engedélyek:** a végleges manifestben csak `INTERNET` (a React Native
alapból kéri, hívást nem indít az app), `VIBRATE`, valamint az
alkalmazászárhoz `USE_BIOMETRIC` és `USE_FINGERPRINT`, továbbá Android 14-től
`DETECT_SCREEN_CAPTURE` (az expo-screen-capture indításkor regisztrál egy
képernyőkép-figyelőt; nélküle az app indításkor összeomlik – ezt a 2026-12-17-i
helyi build mutatta meg). Ez „normál” engedély: telepítéskor magától megkapja,
nem kérdez rá, és csak azt jelzi, hogy készült-e képernyőkép, a képet nem látja.
Tároló-, médiaolvasó- (`READ_MEDIA_IMAGES`, az expo-screen-capture hozná) és
fedőablak-engedély tiltva.

**Adatbiztonság és a zár:** az azonosítást az Android végzi, az app csak a
sikeres/sikertelen eredményt kapja, biometrikus adatot nem lát és nem tárol –
az adatbiztonsági űrlap válaszai („nem gyűjt adatot”) változatlanok.

## Képanyag

| Elem | Méret | Állapot |
|---|---|---|
| Alkalmazásikon | 512×512 PNG | `store/play-icon-512.png` |
| Fejléckép | 1024×500 PNG | `store/play-feature-1024x500.png` |
| Képernyőképek | 1080×2400 (min. 2, max. 8) | `store/screenshots/` – emulátorról |

**Képernyőképek sorrendje** (`store/screenshots/`, Android-emulátorról, 9:41-es
demó állapotsorral, kitalált demóadatokkal):

1. `1-kezdolap.png` – Kezdőlap: havi egyenleg, 49 napos sorozat, „Fa” szint, havi keret 94%
2. `2-keretek-celok.png` – keret kategóriánként és a megtakarítási célok a Kezdőlapon
3. `3-rogzites.png` – gyors rögzítés kategóriákkal, alatta a legutóbbi tételek
4. `4-havi-statisztika.png` – bevétel/kiadás arány fánkdiagramon, kiadások kategóriánként
5. `5-eves-attekintes.png` – éves nézet: havi oszlopok, átlag, összevetés az előző évvel
6. `6-kereses.png` – keresés a tételekben („Tesco” 2026 egészében, 34 találat)
7. `7-megtakaritasi-celok.png` – megtakarítási célok határidővel, havi szükséges összeggel
8. `8-sotet-tema.png` – Kezdőlap az „Éjfél rózsa” sötét színvilággal

A demóadatokat (2025 január – 2026 december, 780 tétel, 3 cél) egy mentésfájl
visszatöltésével töltöttük be a 2026-12-17-i helyi release buildbe (ez egyben a
visszaállítás próbája is volt); a „Mentés mappába” gomb a Documents mappába
helyesen mentett.
