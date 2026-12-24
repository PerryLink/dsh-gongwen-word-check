# dsh-gongwen-word-check

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[中文](README.md) · [English](README-en.md) · [Español](README-es.md) · [Português](README-pt.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-alpha.1 <0.5.0-0` · Node `>=24.9.0 <25` · ऑफ़लाइन केवल-पठन स्थानीय प्लगइन
<!-- automd:compat -->

<!-- automd:npm-downloads -->
> npm कुल डाउनलोड: **8,571** (2026-10-07 से 2026-12-21, [आधिकारिक API](https://api.npmjs.org/downloads/point/2026-10-07:2026-12-21/dsh-gongwen-word-check); npm आधिकारिक गणना, CI/मिरर/बॉट सहित)
<!-- /automd:npm-downloads -->

## अवलोकन

`dsh-gongwen-word-check` कार्यालय सचिवों, मसौदा लेखकों और आधिकारिक दस्तावेज़ समीक्षकों के लिए एक ऑफ़लाइन, केवल-पठन DeepSeek Harness (DSH) प्लगइन है। यह एक या अधिक आधिकारिक दस्तावेज़ रजिस्टर (JSON, YAML, CSV या TSV) पढ़ता है और प्रत्येक पंक्ति की जाँच अंतर्निर्मित नियमसेट `rules/gongwen-word-check.yaml` (`GW-001`–`GW-007`) से करके दस्तावेज़ संख्या, जारी तिथि, दस्तावेज़ प्रकार, मुख्य प्राप्तकर्ता, शीर्षक लंबाई, डुप्लिकेट संख्या और छूटे हुए टेम्पलेट प्लेसहोल्डर में पंक्ति-और-स्तंभ विसंगतियाँ दिखाता है।

![dsh-gongwen-word-check tool card screenshot](docs/assets/dsh-gongwen-word-check-tool-card-2026-12-13.png)

## त्वरित आरंभ

1. प्लगइन इंस्टॉल करें:

```sh
dsh plugin --profile <name> add dsh-gongwen-word-check
```

2. इसे अपने प्रोफ़ाइल पैच में सक्षम करें (डिफ़ॉल्ट रूप से `rules/gongwen-word-check.yaml` का उपयोग होता है):

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
```

3. पंजीकरण सत्यापित करें और बंडल किया गया नमूना चलाएँ (`lib/` बनाने के लिए पहले `pnpm run build` चलाएँ):

```sh
dsh --profile <name> --dump-config | grep 'dsh-gongwen-word-check'
node samples/quickstart/run.mjs
```

अपेक्षित आउटपुट सारांश: `gongwen_word_check: 1 issue(s) — error 0, warn 1, info 0` और `skipped: 1` (`samples/quickstart/expected/result.json` के अनुसार)। अनइंस्टॉल करने के लिए `dsh plugin --profile <name> remove dsh-gongwen-word-check` चलाएँ।

## मुख्य क्षमताएँ

- **डेटा-आधारित 7-नियम रजिस्टर ऑडिट**: दस्तावेज़ संख्या में षट्कोणीय कोष्ठक (`GW-001`), पार्स करने योग्य जारी तिथियाँ (`GW-002`), संगठन-कॉन्फ़िगर दस्तावेज़ प्रकार (`GW-003`), मुख्य प्राप्तकर्ता (`GW-004`), शीर्षक लंबाई सीमा (`GW-005`), रजिस्टर के भीतर व क्रॉस-फ़ाइल डुप्लिकेट संख्याएँ (`GW-006`) और टेम्पलेट प्लेसहोल्डर (`GW-007`) की जाँच करता है।
- **मल्टी-फ़ॉर्मेट केवल-पठन इनजेशन**: स्रोत फ़ाइलों को बदले बिना `file`, `files` या इनलाइन `material` के माध्यम से JSON, YAML, CSV या TSV स्वीकार करता है और निष्कर्षों के साथ गैर-घातक पार्स `warnings` लौटाता है।
- **स्पष्ट स्किप और उद्धरण गार्ड**: `GW-003` खाली अनुमत-प्रकार सूची के साथ आता है और चुपचाप पास होने के बजाय खुद को `skipped` में दर्ज करता है; लोड-टाइम गार्ड हर नियम उद्धरण की पुष्टि करते हैं और गंभीरता को `warn` या `info` तक सीमित रखते हैं।
- **पूर्ण 0.3.x सतह**: समर्पित Web UI टूल कार्ड (`./client`) के साथ सक्रिय प्रोफ़ाइल के समर्थन पर `gongwen-word-check` स्किल और `/gongwen` कमांड प्रदान करता है।

## कार्यप्रणाली

यह प्लगइन पूरी तरह से मेमोरी में नियतात्मक मिलान करता है: रजिस्टर पंक्तियों को पार्स करने के बाद, यह संस्करणित YAML नियमसेट का मूल्यांकन करता है और वैकल्पिक Markdown रेंडरिंग (`output.render`) तथा SARIF निर्यात के साथ संरचित `issues`, `skipped`, `clean`, `execution` और `warnings` फ़ील्ड लौटाता है।

![dsh-gongwen-word-check boundary and flow diagram](docs/assets/dsh-gongwen-word-check-flow-v5-light.svg)

## कमांड, टूल और UI

- **टूल**: `gongwen_word_check` (`file`, `files` और `material` समर्थित; पूर्ण पैरामीटर और नियम तालिकाएँ [docs/configuration.md](docs/configuration.md) में हैं)।
- **स्किल और कमांड**: स्किल/कमांड दिखाने वाली प्रोफ़ाइलों में `gongwen-word-check` स्किल और `/gongwen` कमांड पंजीकृत करता है; न्यूनतम प्रोफ़ाइलों में टूल सीधे कॉल किया जा सकता है।
- **UI**: `./client` के माध्यम से समर्पित Web UI टूल कार्ड प्रदान करता है। अतिरिक्त डिज़ाइन नोट्स [docs/DETAIL.md](docs/DETAIL.md) में उपलब्ध हैं।

## कॉन्फ़िगरेशन

मुख्य विकल्पों में `rulesFile`, `disabledRules`, `onlyRules`, `docKinds`, `maxTitleLength`, `placeholderTerms` और `maxMaterialBytes` शामिल हैं। पूर्ण स्कीमा, नियम सूची और मानक संदर्भ के लिए [docs/configuration.md](docs/configuration.md) देखें।

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
      config:
        docKinds: [通知, 请示, 批复, 报告, 函, 纪要]
        maxTitleLength: 60
```

## सुरक्षा सीमाएँ, अनुमतियाँ और ज्ञात सीमाएँ

- **अनुमतियाँ**: पूर्णतः स्थानीय, केवल-पठन ESM प्लगइन (`network: false`, `writes: []`), जिसमें कोई आउटबाउंड नेटवर्क ट्रैफ़िक, मॉडल कॉल या फ़ाइल लेखन नहीं है।
- **ऑडिट दायरा**: केवल **रजिस्टर टेक्स्ट फ़ील्ड** की जाँच करता है, भौतिक दस्तावेज़ लेआउट (फ़ॉन्ट, मार्जिन, मुहर स्थान) या विराम-चिह्न मानकों की नहीं। आउटपुट मानव समीक्षकों के लिए तथ्यात्मक विसंगति सूची है, अनुपालन निर्णय नहीं।
- **स्थानीय डिफ़ॉल्ट**: `GW-005` में 60-वर्ण सीमा GB/T 9704-2012 आवश्यकता नहीं बल्कि एक स्थानीय डिफ़ॉल्ट है; `GW-007` संपादित शीर्षकों पर गलत अलार्म से बचने के लिए `某` को डिफ़ॉल्ट प्लेसहोल्डर सूची से जानबूझकर बाहर रखता है।

## संगतता

- **होस्ट और रनटाइम**: DeepSeek Harness `>=0.4.0-alpha.1 <0.5.0-0`, Node.js `>=24.9.0 <25` और `pnpm@11.7.0`।
- **मैट्रिक्स और इतिहास**: [docs/compatibility.md](docs/compatibility.md) और [CHANGELOG.md](CHANGELOG.md) देखें।

## एक्सटेंशन और उन्नत उपयोग

- **कस्टम नियमसेट**: `rules/gongwen-word-check.yaml` की प्रतिलिपि बनाएँ और TypeScript बदले बिना नियम या शब्दावली अनुकूलित करने के लिए `rulesFile` को अपने कस्टम YAML पर इंगित करें।
- **क्रॉस-फ़ाइल डिडुप्लिकेशन और CI**: बैचों के बीच डुप्लिकेट दस्तावेज़ संख्या (`GW-006`) खोजने के लिए `files` के माध्यम से कई रजिस्टर पास करें, या स्वचालित समीक्षा पाइपलाइन के लिए SARIF निर्यात करें।

## अक्सर पूछे जाने वाले प्रश्न

**「二〇二六年三月十五日」 जैसी चीनी-वर्ण तिथि पर चेतावनी क्यों आती है?**
`GW-002` GB/T 9704-2012 खंड 7.3.5.4 का पालन करता है और अरबी-अंक तिथियों (जैसे `2026-03-15` या `2026年3月15日`) को पार्स करता है। चीनी-अंक तिथियाँ अपार्स करने योग्य बताई जाती हैं ताकि समीक्षक उन्हें सामान्य कर सकें या `disabledRules` से नियम बंद कर सकें।

**यदि `docKinds` खाली छोड़ा जाए तो क्या `GW-003` चुपचाप पास हो जाएगा?**
नहीं। जब `docKinds` खाली होता है, तो `GW-003` स्पष्ट कारण के साथ खुद को `skipped` में दर्ज करता है ताकि खाली `issues` सूची को पूर्ण पास न समझा जाए।

**क्या मैं Excel या Word फ़ाइलें सीधे पास कर सकता हूँ?**
टूल सीधे JSON, YAML, CSV और TSV पढ़ता है। पहले Excel/Word तालिकाओं को CSV/TSV में निर्यात करें या टूल कॉल करने से पहले चैट में सहायक से रूपांतरित कराएँ।

## पारिस्थितिकी तंत्र और इंटरऑपरेबिलिटी

[PerryLink](https://github.com/PerryLink) DeepSeek Harness प्लगइन परिवार का हिस्सा, जो डिस्पैच वर्कफ़्लो जाँच के लिए `dsh-gongwen-flow-check` के साथ सहजता से जुड़ता है। सभी 99 प्लगइन और उनकी स्थिति [docs/family.md](docs/family.md) में देखें।

## विकास और लाइसेंस

```sh
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` टाइप-चेकिंग, Vitest परीक्षण, क्लाइंट सिंटैक्स सत्यापन (`check:client`), उद्धरण गार्ड (`check:citations`), README सिंक जाँच, स्व-निहित सत्यापन और लॉकफ़ाइल ड्रिफ्ट जाँच चलाता है। [Apache-2.0](LICENSE) के तहत लाइसेंस प्राप्त।

<!-- automd:footer -->
