# dsh-gongwen-word-check

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · ऑफ़लाइन रीड-ओनली लोकल प्लगइन

## परिचय

`dsh-gongwen-word-check` कार्यालय सचिवों, मसौदा लेखकों और दस्तावेज़ समीक्षकों के लिए एक ऑफ़लाइन, रीड-ओनली DeepSeek Harness (DSH) प्लगइन है। यह एक या अधिक आधिकारिक दस्तावेज़ रजिस्टर (JSON, YAML, CSV या TSV) पढ़ता है और बंडल किए गए नियम-सेट `rules/gongwen-word-check.yaml` (`GW-001`–`GW-007`) के आधार पर दस्तावेज़ संख्या, जारी तिथि, दस्तावेज़ प्रकार सूची, मुख्य प्राप्तकर्ता, शीर्षक लंबाई सीमा, डुप्लिकेट संख्या और टेम्पलेट प्लेसहोल्डर की पंक्ति-दर-पंक्ति जाँच करता है।

![dsh-gongwen-word-check टूल कार्ड](docs/assets/dsh-gongwen-word-check-tool-card-2026-12-13.png)

## त्वरित शुरुआत

1. प्लगइन इंस्टॉल करें:

```sh
dsh plugin --profile <name> add dsh-gongwen-word-check
```

2. अपने प्रोफ़ाइल पैच में सक्षम करें (डिफ़ॉल्ट रूप से `rules/gongwen-word-check.yaml` का उपयोग होता है):

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
```

3. पंजीकरण सत्यापित करें और बंडल किया गया नमूना चलाएँ (स्रोत से चलाने पर पहले `pnpm run build` चलाएँ):

```sh
dsh --profile <name> --dump-config | grep 'dsh-gongwen-word-check'
node samples/quickstart/run.mjs
```

नमूना `samples/quickstart/input/GW-001-unsafe.json` का अपेक्षित आउटपुट `gongwen_word_check: 1 issue(s) — error 0, warn 1, info 0` और `skipped: 1` है। अनइंस्टॉल करने के लिए `dsh plugin --profile <name> remove dsh-gongwen-word-check` चलाएँ। Excel/WPS से निर्यात करते समय **CSV UTF-8** चुनें।

## मुख्य क्षमताएँ

- **डेटा-संचालित 7-नियम रजिस्टर ऑडिट**: दस्तावेज़ संख्या (`GW-001`), जारी तिथि (`GW-002`), संगठन की दस्तावेज़ प्रकार सूची (`GW-003`), मुख्य प्राप्तकर्ता (`GW-004`), शीर्षक लंबाई सीमा (`GW-005`), एकल व क्रॉस-फ़ाइल डुप्लिकेट संख्या (`GW-006`), और प्लेसहोल्डर (`GW-007`) की जाँच।
- **बहु-प्रारूप रीड-ओनली पार्सिंग**: `file`, `files` या इनलाइन `material` के माध्यम से JSON, YAML, CSV और TSV स्वीकार करता है तथा मूल फ़ाइलों में कोई बदलाव नहीं करता।
- **स्पष्ट स्किप रिपोर्ट और उद्धरण गार्ड**: `GW-003` की `docKinds` सूची डिफ़ॉल्ट रूप से खाली होती है और कॉन्फ़िगर न होने पर `skipped` में रिपोर्ट होती है; लोड-टाइम पर उद्धरण व गंभीरता सीमा (`warn`/`info`) सत्यापित होती है।
- **Web UI टूल कार्ड और स्किल समर्थन**: `./client` के माध्यम से Web UI टूल कार्ड और समर्थित प्रोफ़ाइल में `gongwen-word-check` स्किल व `/gongwen` कमांड प्रदान करता है।

## कार्यप्रणाली

प्लगइन मेमोरी में पूरी तरह नियतात्मक मिलान करता है और संरचित `issues`, `skipped`, `clean`, `execution` तथा `warnings` लौटाता है, जिन्हें Markdown या SARIF में निर्यात किया जा सकता है।

![dsh-gongwen-word-check वर्कफ़्लो आरेख](docs/assets/dsh-gongwen-word-check-flow-v5-light.svg)

## कमांड, टूल और UI

- **टूल**: `gongwen_word_check` (`file`, `files`, `material` समर्थित; पूर्ण विवरण [docs/configuration.md](docs/configuration.md) में)।
- **स्किल व कमांड**: `gongwen-word-check` स्किल और `/gongwen` कमांड पंजीकृत करता है।
- **UI**: `./client` से Web UI टूल कार्ड उपलब्ध कराता है; अतिरिक्त जानकारी [docs/DETAIL.md](docs/DETAIL.md) में है।

## कॉन्फ़िगरेशन

मुख्य कॉन्फ़िगरेशन कुंजियाँ `rulesFile`, `disabledRules`, `onlyRules`, `docKinds`, `maxTitleLength`, `placeholderTerms` और `maxMaterialBytes` हैं। पूर्ण स्कीमा और नियम सूची के लिए [docs/configuration.md](docs/configuration.md) देखें।

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
      config:
        docKinds: [通知, 请示, 批复, 报告, 函, 纪要]
        maxTitleLength: 60
```

## सुरक्षा सीमाएँ, अनुमतियाँ और ज्ञात सीमाएँ

- **अनुमतियाँ**: पूर्णतः स्थानीय रीड-ओनली ESM प्लगइन (`network: false`, `writes: []`) — कोई नेटवर्क अनुरोध या फ़ाइल संशोधन नहीं।
- **जाँच सीमा**: केवल रजिस्टर के टेक्स्ट फ़ील्ड जाँचता है, भौतिक दस्तावेज़ लेआउट (फ़ॉन्ट, मार्जिन, मुहर) या विराम-चिह्न नियम नहीं। आउटपुट केवल मानव समीक्षा हेतु अंतर सूची है।
- **स्थानीय डिफ़ॉल्ट**: `GW-005` में 60-वर्ण सीमा स्थानीय डिफ़ॉल्ट है (GB/T 9704-2012 मान नहीं); `GW-007` जानबूझकर `某` को डिफ़ॉल्ट सूची से बाहर रखता है।

## संगतता

- **होस्ट और रनटाइम**: DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`, Node.js `^24.22.3 || >=26.13.1`, और `pnpm@11.28.5`।
- **मैट्रिक्स**: [docs/compatibility.md](docs/compatibility.md) और [CHANGELOG.md](CHANGELOG.md) देखें।

## विस्तार और उन्नत उपयोग

- **कस्टम नियम-सेट**: `rules/gongwen-word-check.yaml` कॉपी करें और `rulesFile` को अपनी YAML फ़ाइल पर सेट करें।
- **क्रॉस-फ़ाइल डुप्लिकेट और CI**: `files` में एकाधिक रजिस्टर देकर `GW-006` डुप्लिकेट जाँचें या SARIF को CI में जोड़ें।

## FAQ

**चीनी अंकों वाली तिथि पर चेतावनी क्यों आती है?**
`GW-002` GB/T 9704-2012 7.3.5.4 के अनुसार अरबी अंकों वाली तिथियाँ (`2026-03-15` आदि) पार्स करता है; आप स्वरूप मानकीकृत कर सकते हैं या `disabledRules` से नियम बंद कर सकते हैं।

**क्या `docKinds` खाली रहने पर `GW-003` चुपचाप पास हो जाता है?**
नहीं। यह कारण सहित स्पष्ट रूप से `skipped` में दर्ज होता है।

**क्या Excel या Word फ़ाइलें सीधे दी जा सकती हैं?**
यह JSON, YAML, CSV और TSV सीधे पढ़ता है; Excel/Word को पहले UTF-8 CSV/TSV में निर्यात करें।

## इकोसिस्टम और अंतर-संचालन

यह PerryLink के DeepSeek Harness प्लगइन परिवार का हिस्सा है और `dsh-gongwen-flow-check` के साथ सहजता से कार्य करता है। पूर्ण सूची [docs/family.md](docs/family.md) में देखें।

## विकास और लाइसेंस

```sh
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` टाइपचेक, यूनिट टेस्ट, `check:client`, `check:citations`, README सिंक, सेल्फ़-कंटेंड और लॉकफ़ाइल जाँच चलाता है। [Apache-2.0](LICENSE) लाइसेंस के अंतर्गत।
