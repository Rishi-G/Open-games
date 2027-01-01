# Open Games

Browser में चलने वाले ओपन वर्ल्ड गेम्स।

## Barfili Raah

**[Play / खेलो](https://rishi-g.github.io/Open-games/)**

![Barfili Raah](media/barfili-raah.jpg)

धूप वाली सुबह, बर्फ़ से ढकी वादी में 3D ओपन वर्ल्ड ड्राइविंग गेम। 45 गाड़ियाँ और बाइक्स, सब काल्पनिक कंपनियों की।

- असली जैसे 3D मॉडल: कारों में पूरा अंदर का हिस्सा, चलते मीटर और मैप, बाइक पर हैंडल पकड़े राइडर
- ऑटो-रिक्शा, "Horn OK Please" वाला माल ट्रक, सामान लदी मिनीबस, काली-पीली टैक्सी
- शोरूम: गाड़ी, रंग, अपना किरदार, हेलमेट और खड़े होने का अंदाज़ चुनो
- गाड़ी से उतरकर पैदल चलो, किसी भी खड़ी या चलती गाड़ी में बैठो
- बाइक ज़ोर से टकराई तो राइडर सच में गिरता है, फिर उठता है (सेटिंग से बंद कर सकते हो)
- सात इलाके: Snowy Town, Ring Valley, Mountain Highway, Alpine Village, Pine Forest, Metro City, Open Countryside
- दुकानों के अंदर सजा सामान, बिजली के खंभे और तार, फुटपाथ पर ठेले, कुर्सियाँ, सिलेंडर, डिब्बे
- Snowy Town के पार्क में सर्दी का मेला: रोशनी वाला पेड़, दुकानें, झालर
- 17 इवेंट: रेस, ड्रिफ़्ट, पहाड़ी चढ़ाई, ऑफ़ रोड
- सिग्नल मानता ट्रैफ़िक, चलते लोग, 8 तरह का मौसम, दिन और रात
- 9 कैमरे, फ़ोटो मोड, मोशन ब्लर
- स्क्रीन की पूरी रफ़्तार (60, 90, 120 Hz) पर चलने के लिए बना: ज़रूरत पड़े तो गेम खुद क्वालिटी घटाता है
- बाइक में रिवर्स नहीं: रुककर ब्रेक दबाए रखो और हैंडल मोड़ो, बाइक वहीं घूम जाती है
- फ़ोन, टैबलेट, कीबोर्ड और गेमपैड

### चलाना

```sh
cd barfili-raah
python3 -m http.server 8000
```

फिर `http://localhost:8000` खोलो। Three.js r160 CDN से आता है, इसलिए इंटरनेट चाहिए।

### कंट्रोल

WASD चलाना, Space हैंडब्रेक, E उतरना या बैठना, G गाड़ी चुनना, V अगली गाड़ी, C कैमरा, M नक्शा, H हॉर्न, R सीधा करना। फ़ोन पर बटन और जॉयस्टिक स्क्रीन पर हैं।

### Android ऐप

`android/` में ऐप का कोड है। पूरा गेम ऐप के अंदर रहता है, इसलिए बिना इंटरनेट भी चलता है। Ubuntu पर:

```sh
sudo apt install default-jdk-headless aapt apksigner zipalign dalvik-exchange libandroid-23-java android-sdk-platform-23
cd android
curl -LO https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js
KEY_STORE=/path/to/your.keystore KEY_PASS=... ./build.sh
```

नया वर्शन बनाते समय `CODE` बढ़ाओ (जैसे `CODE=2 NAME=1.1`) और वही keystore इस्तेमाल करो। Keystore कभी GitHub पर मत डालना।

### कोड

| फ़ाइल | काम |
|---|---|
| `assets.js` | मॉडल और टेक्सचर लोड करना |
| `vehicles.js`, `vmesh.js` | गाड़ियाँ, पेंट, राइडर |
| `people.js`, `life.js` | लोग, सिग्नल, ट्रैफ़िक |
| `drive.js`, `fall.js` | ड्राइविंग फ़िज़िक्स, टक्कर, बाइक से गिरना |
| `smooth.js` | दूर की गाड़ियाँ एक टुकड़े में, स्थिर परछाई, फ़्रेम रेट संभालना |
| `world.js`, `regions.js`, `nature.js` | ज़मीन, सड़कें, शहर, जंगल, आसमान |
| `props.js`, `show.js` | घर, सड़क किनारे का सामान, शोरूम |
| `pbr.js`, `fx.js` | मटेरियल, reflections, bloom, motion blur |
| `weather.js` | मौसम |
| `game.js`, `play.js`, `hud.js` | कैमरा, आवाज़, इवेंट, स्क्रीन |

### क्रेडिट

3D मॉडल और टेक्सचर की पूरी सूची और लाइसेंस: [`barfili-raah/assets/CREDITS.md`](barfili-raah/assets/CREDITS.md)
