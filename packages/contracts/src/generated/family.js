// 此文件由pnpm --filter @telltale/contracts generate生成。
var __getOwnPropNames = Object.getOwnPropertyNames;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};

// ../../node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/ucs2length.js
var require_ucs2length = __commonJS({
  "../../node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/ucs2length.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    function ucs2length(str) {
      const len = str.length;
      let length = 0;
      let pos = 0;
      let value;
      while (pos < len) {
        length++;
        value = str.charCodeAt(pos++);
        if (value >= 55296 && value <= 56319 && pos < len) {
          value = str.charCodeAt(pos);
          if ((value & 64512) === 56320)
            pos++;
        }
      }
      return length;
    }
    exports.default = ucs2length;
    ucs2length.code = 'require("ajv/dist/runtime/ucs2length").default';
  }
});

// ../../node_modules/.pnpm/ajv-formats@3.0.1_ajv@8.20.0/node_modules/ajv-formats/dist/formats.js
var require_formats = __commonJS({
  "../../node_modules/.pnpm/ajv-formats@3.0.1_ajv@8.20.0/node_modules/ajv-formats/dist/formats.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.formatNames = exports.fastFormats = exports.fullFormats = void 0;
    function fmtDef(validate, compare) {
      return { validate, compare };
    }
    exports.fullFormats = {
      // date: http://tools.ietf.org/html/rfc3339#section-5.6
      date: fmtDef(date, compareDate),
      // date-time: http://tools.ietf.org/html/rfc3339#section-5.6
      time: fmtDef(getTime(true), compareTime),
      "date-time": fmtDef(getDateTime(true), compareDateTime),
      "iso-time": fmtDef(getTime(), compareIsoTime),
      "iso-date-time": fmtDef(getDateTime(), compareIsoDateTime),
      // duration: https://tools.ietf.org/html/rfc3339#appendix-A
      duration: /^P(?!$)((\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+S)?)?|(\d+W)?)$/,
      uri,
      "uri-reference": /^(?:[a-z][a-z0-9+\-.]*:)?(?:\/?\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'"()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)?(?:\?(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?$/i,
      // uri-template: https://tools.ietf.org/html/rfc6570
      "uri-template": /^(?:(?:[^\x00-\x20"'<>%\\^`{|}]|%[0-9a-f]{2})|\{[+#./;?&=,!@|]?(?:[a-z0-9_]|%[0-9a-f]{2})+(?::[1-9][0-9]{0,3}|\*)?(?:,(?:[a-z0-9_]|%[0-9a-f]{2})+(?::[1-9][0-9]{0,3}|\*)?)*\})*$/i,
      // For the source: https://gist.github.com/dperini/729294
      // For test cases: https://mathiasbynens.be/demo/url-regex
      url: /^(?:https?|ftp):\/\/(?:\S+(?::\S*)?@)?(?:(?!(?:10|127)(?:\.\d{1,3}){3})(?!(?:169\.254|192\.168)(?:\.\d{1,3}){2})(?!172\.(?:1[6-9]|2\d|3[0-1])(?:\.\d{1,3}){2})(?:[1-9]\d?|1\d\d|2[01]\d|22[0-3])(?:\.(?:1?\d{1,2}|2[0-4]\d|25[0-5])){2}(?:\.(?:[1-9]\d?|1\d\d|2[0-4]\d|25[0-4]))|(?:(?:[a-z0-9\u{00a1}-\u{ffff}]+-)*[a-z0-9\u{00a1}-\u{ffff}]+)(?:\.(?:[a-z0-9\u{00a1}-\u{ffff}]+-)*[a-z0-9\u{00a1}-\u{ffff}]+)*(?:\.(?:[a-z\u{00a1}-\u{ffff}]{2,})))(?::\d{2,5})?(?:\/[^\s]*)?$/iu,
      email: /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i,
      hostname: /^(?=.{1,253}\.?$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[-0-9a-z]{0,61}[0-9a-z])?)*\.?$/i,
      // optimized https://www.safaribooksonline.com/library/view/regular-expressions-cookbook/9780596802837/ch07s16.html
      ipv4: /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/,
      ipv6: /^((([0-9a-f]{1,4}:){7}([0-9a-f]{1,4}|:))|(([0-9a-f]{1,4}:){6}(:[0-9a-f]{1,4}|((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){5}(((:[0-9a-f]{1,4}){1,2})|:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){4}(((:[0-9a-f]{1,4}){1,3})|((:[0-9a-f]{1,4})?:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){3}(((:[0-9a-f]{1,4}){1,4})|((:[0-9a-f]{1,4}){0,2}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){2}(((:[0-9a-f]{1,4}){1,5})|((:[0-9a-f]{1,4}){0,3}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){1}(((:[0-9a-f]{1,4}){1,6})|((:[0-9a-f]{1,4}){0,4}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(:(((:[0-9a-f]{1,4}){1,7})|((:[0-9a-f]{1,4}){0,5}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:)))$/i,
      regex,
      // uuid: http://tools.ietf.org/html/rfc4122
      uuid: /^(?:urn:uuid:)?[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i,
      // JSON-pointer: https://tools.ietf.org/html/rfc6901
      // uri fragment: https://tools.ietf.org/html/rfc3986#appendix-A
      "json-pointer": /^(?:\/(?:[^~/]|~0|~1)*)*$/,
      "json-pointer-uri-fragment": /^#(?:\/(?:[a-z0-9_\-.!$&'()*+,;:=@]|%[0-9a-f]{2}|~0|~1)*)*$/i,
      // relative JSON-pointer: http://tools.ietf.org/html/draft-luff-relative-json-pointer-00
      "relative-json-pointer": /^(?:0|[1-9][0-9]*)(?:#|(?:\/(?:[^~/]|~0|~1)*)*)$/,
      // the following formats are used by the openapi specification: https://spec.openapis.org/oas/v3.0.0#data-types
      // byte: https://github.com/miguelmota/is-base64
      byte,
      // signed 32 bit integer
      int32: { type: "number", validate: validateInt32 },
      // signed 64 bit integer
      int64: { type: "number", validate: validateInt64 },
      // C-type float
      float: { type: "number", validate: validateNumber },
      // C-type double
      double: { type: "number", validate: validateNumber },
      // hint to the UI to hide input strings
      password: true,
      // unchecked string payload
      binary: true
    };
    exports.fastFormats = {
      ...exports.fullFormats,
      date: fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\d$/, compareDate),
      time: fmtDef(/^(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)$/i, compareTime),
      "date-time": fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\dt(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)$/i, compareDateTime),
      "iso-time": fmtDef(/^(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)?$/i, compareIsoTime),
      "iso-date-time": fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\d[t\s](?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)?$/i, compareIsoDateTime),
      // uri: https://github.com/mafintosh/is-my-json-valid/blob/master/formats.js
      uri: /^(?:[a-z][a-z0-9+\-.]*:)(?:\/?\/)?[^\s]*$/i,
      "uri-reference": /^(?:(?:[a-z][a-z0-9+\-.]*:)?\/?\/)?(?:[^\\\s#][^\s#]*)?(?:#[^\\\s]*)?$/i,
      // email (sources from jsen validator):
      // http://stackoverflow.com/questions/201323/using-a-regular-expression-to-validate-an-email-address#answer-8829363
      // http://www.w3.org/TR/html5/forms.html#valid-e-mail-address (search for 'wilful violation')
      email: /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i
    };
    exports.formatNames = Object.keys(exports.fullFormats);
    function isLeapYear(year) {
      return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    }
    var DATE = /^(\d\d\d\d)-(\d\d)-(\d\d)$/;
    var DAYS = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    function date(str) {
      const matches = DATE.exec(str);
      if (!matches)
        return false;
      const year = +matches[1];
      const month = +matches[2];
      const day = +matches[3];
      return month >= 1 && month <= 12 && day >= 1 && day <= (month === 2 && isLeapYear(year) ? 29 : DAYS[month]);
    }
    function compareDate(d1, d2) {
      if (!(d1 && d2))
        return void 0;
      if (d1 > d2)
        return 1;
      if (d1 < d2)
        return -1;
      return 0;
    }
    var TIME = /^(\d\d):(\d\d):(\d\d(?:\.\d+)?)(z|([+-])(\d\d)(?::?(\d\d))?)?$/i;
    function getTime(strictTimeZone) {
      return function time(str) {
        const matches = TIME.exec(str);
        if (!matches)
          return false;
        const hr = +matches[1];
        const min = +matches[2];
        const sec = +matches[3];
        const tz = matches[4];
        const tzSign = matches[5] === "-" ? -1 : 1;
        const tzH = +(matches[6] || 0);
        const tzM = +(matches[7] || 0);
        if (tzH > 23 || tzM > 59 || strictTimeZone && !tz)
          return false;
        if (hr <= 23 && min <= 59 && sec < 60)
          return true;
        const utcMin = min - tzM * tzSign;
        const utcHr = hr - tzH * tzSign - (utcMin < 0 ? 1 : 0);
        return (utcHr === 23 || utcHr === -1) && (utcMin === 59 || utcMin === -1) && sec < 61;
      };
    }
    function compareTime(s1, s2) {
      if (!(s1 && s2))
        return void 0;
      const t1 = (/* @__PURE__ */ new Date("2020-01-01T" + s1)).valueOf();
      const t2 = (/* @__PURE__ */ new Date("2020-01-01T" + s2)).valueOf();
      if (!(t1 && t2))
        return void 0;
      return t1 - t2;
    }
    function compareIsoTime(t1, t2) {
      if (!(t1 && t2))
        return void 0;
      const a1 = TIME.exec(t1);
      const a2 = TIME.exec(t2);
      if (!(a1 && a2))
        return void 0;
      t1 = a1[1] + a1[2] + a1[3];
      t2 = a2[1] + a2[2] + a2[3];
      if (t1 > t2)
        return 1;
      if (t1 < t2)
        return -1;
      return 0;
    }
    var DATE_TIME_SEPARATOR = /t|\s/i;
    function getDateTime(strictTimeZone) {
      const time = getTime(strictTimeZone);
      return function date_time(str) {
        const dateTime = str.split(DATE_TIME_SEPARATOR);
        return dateTime.length === 2 && date(dateTime[0]) && time(dateTime[1]);
      };
    }
    function compareDateTime(dt1, dt2) {
      if (!(dt1 && dt2))
        return void 0;
      const d1 = new Date(dt1).valueOf();
      const d2 = new Date(dt2).valueOf();
      if (!(d1 && d2))
        return void 0;
      return d1 - d2;
    }
    function compareIsoDateTime(dt1, dt2) {
      if (!(dt1 && dt2))
        return void 0;
      const [d1, t1] = dt1.split(DATE_TIME_SEPARATOR);
      const [d2, t2] = dt2.split(DATE_TIME_SEPARATOR);
      const res = compareDate(d1, d2);
      if (res === void 0)
        return void 0;
      return res || compareTime(t1, t2);
    }
    var NOT_URI_FRAGMENT = /\/|:/;
    var URI = /^(?:[a-z][a-z0-9+\-.]*:)(?:\/?\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)(?:\?(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?$/i;
    function uri(str) {
      return NOT_URI_FRAGMENT.test(str) && URI.test(str);
    }
    var BYTE = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/gm;
    function byte(str) {
      BYTE.lastIndex = 0;
      return BYTE.test(str);
    }
    var MIN_INT32 = -(2 ** 31);
    var MAX_INT32 = 2 ** 31 - 1;
    function validateInt32(value) {
      return Number.isInteger(value) && value <= MAX_INT32 && value >= MIN_INT32;
    }
    function validateInt64(value) {
      return Number.isInteger(value);
    }
    function validateNumber() {
      return true;
    }
    var Z_ANCHOR = /[^\\]\\Z/;
    function regex(str) {
      if (Z_ANCHOR.test(str))
        return false;
      try {
        new RegExp(str);
        return true;
      } catch (e) {
        return false;
      }
    }
  }
});

// ../../node_modules/.pnpm/fast-deep-equal@3.1.3/node_modules/fast-deep-equal/index.js
var require_fast_deep_equal = __commonJS({
  "../../node_modules/.pnpm/fast-deep-equal@3.1.3/node_modules/fast-deep-equal/index.js"(exports, module) {
    "use strict";
    module.exports = function equal(a, b) {
      if (a === b) return true;
      if (a && b && typeof a == "object" && typeof b == "object") {
        if (a.constructor !== b.constructor) return false;
        var length, i, keys;
        if (Array.isArray(a)) {
          length = a.length;
          if (length != b.length) return false;
          for (i = length; i-- !== 0; )
            if (!equal(a[i], b[i])) return false;
          return true;
        }
        if (a.constructor === RegExp) return a.source === b.source && a.flags === b.flags;
        if (a.valueOf !== Object.prototype.valueOf) return a.valueOf() === b.valueOf();
        if (a.toString !== Object.prototype.toString) return a.toString() === b.toString();
        keys = Object.keys(a);
        length = keys.length;
        if (length !== Object.keys(b).length) return false;
        for (i = length; i-- !== 0; )
          if (!Object.prototype.hasOwnProperty.call(b, keys[i])) return false;
        for (i = length; i-- !== 0; ) {
          var key = keys[i];
          if (!equal(a[key], b[key])) return false;
        }
        return true;
      }
      return a !== a && b !== b;
    };
  }
});

// ../../node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/equal.js
var require_equal = __commonJS({
  "../../node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/equal.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var equal = require_fast_deep_equal();
    equal.code = 'require("ajv/dist/runtime/equal").default';
    exports.default = equal;
  }
});

// validators.cjs
var require_validators = __commonJS({
  "validators.cjs"(exports) {
    exports.FamilyPrincipal = validate10;
    var formats0 = /^(?:urn:uuid:)?[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
    var func2 = require_ucs2length().default;
    function validate10(data, { instancePath = "", parentData, parentDataProperty, rootData = data } = {}) {
      let vErrors = null;
      let errors = 0;
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          let missing0;
          if (data.familyId === void 0 && (missing0 = "familyId") || data.adultId === void 0 && (missing0 = "adultId") || data.mode === void 0 && (missing0 = "mode")) {
            validate10.errors = [{ instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: missing0 }, message: "must have required property '" + missing0 + "'" }];
            return false;
          } else {
            const _errs1 = errors;
            for (const key0 in data) {
              if (!(key0 === "familyId" || key0 === "adultId" || key0 === "mode")) {
                validate10.errors = [{ instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" }];
                return false;
                break;
              }
            }
            if (_errs1 === errors) {
              if (data.familyId !== void 0) {
                let data0 = data.familyId;
                const _errs2 = errors;
                if (errors === _errs2) {
                  if (errors === _errs2) {
                    if (typeof data0 === "string") {
                      if (func2(data0) > 36) {
                        validate10.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                        return false;
                      } else {
                        if (func2(data0) < 36) {
                          validate10.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                          return false;
                        } else {
                          if (!formats0.test(data0)) {
                            validate10.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                            return false;
                          }
                        }
                      }
                    } else {
                      validate10.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                      return false;
                    }
                  }
                }
                var valid0 = _errs2 === errors;
              } else {
                var valid0 = true;
              }
              if (valid0) {
                if (data.adultId !== void 0) {
                  let data1 = data.adultId;
                  const _errs4 = errors;
                  if (errors === _errs4) {
                    if (errors === _errs4) {
                      if (typeof data1 === "string") {
                        if (func2(data1) > 36) {
                          validate10.errors = [{ instancePath: instancePath + "/adultId", schemaPath: "#/properties/adultId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                          return false;
                        } else {
                          if (func2(data1) < 36) {
                            validate10.errors = [{ instancePath: instancePath + "/adultId", schemaPath: "#/properties/adultId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                            return false;
                          } else {
                            if (!formats0.test(data1)) {
                              validate10.errors = [{ instancePath: instancePath + "/adultId", schemaPath: "#/properties/adultId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                              return false;
                            }
                          }
                        }
                      } else {
                        validate10.errors = [{ instancePath: instancePath + "/adultId", schemaPath: "#/properties/adultId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                        return false;
                      }
                    }
                  }
                  var valid0 = _errs4 === errors;
                } else {
                  var valid0 = true;
                }
                if (valid0) {
                  if (data.mode !== void 0) {
                    let data2 = data.mode;
                    const _errs6 = errors;
                    const _errs7 = errors;
                    let valid1 = false;
                    const _errs8 = errors;
                    if (typeof data2 !== "string") {
                      const err0 = { instancePath: instancePath + "/mode", schemaPath: "#/properties/mode/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                      if (vErrors === null) {
                        vErrors = [err0];
                      } else {
                        vErrors.push(err0);
                      }
                      errors++;
                    }
                    if ("adult" !== data2) {
                      const err1 = { instancePath: instancePath + "/mode", schemaPath: "#/properties/mode/anyOf/0/const", keyword: "const", params: { allowedValue: "adult" }, message: "must be equal to constant" };
                      if (vErrors === null) {
                        vErrors = [err1];
                      } else {
                        vErrors.push(err1);
                      }
                      errors++;
                    }
                    var _valid0 = _errs8 === errors;
                    valid1 = valid1 || _valid0;
                    if (!valid1) {
                      const _errs10 = errors;
                      if (typeof data2 !== "string") {
                        const err2 = { instancePath: instancePath + "/mode", schemaPath: "#/properties/mode/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                        if (vErrors === null) {
                          vErrors = [err2];
                        } else {
                          vErrors.push(err2);
                        }
                        errors++;
                      }
                      if ("child" !== data2) {
                        const err3 = { instancePath: instancePath + "/mode", schemaPath: "#/properties/mode/anyOf/1/const", keyword: "const", params: { allowedValue: "child" }, message: "must be equal to constant" };
                        if (vErrors === null) {
                          vErrors = [err3];
                        } else {
                          vErrors.push(err3);
                        }
                        errors++;
                      }
                      var _valid0 = _errs10 === errors;
                      valid1 = valid1 || _valid0;
                    }
                    if (!valid1) {
                      const err4 = { instancePath: instancePath + "/mode", schemaPath: "#/properties/mode/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                      if (vErrors === null) {
                        vErrors = [err4];
                      } else {
                        vErrors.push(err4);
                      }
                      errors++;
                      validate10.errors = vErrors;
                      return false;
                    } else {
                      errors = _errs7;
                      if (vErrors !== null) {
                        if (_errs7) {
                          vErrors.length = _errs7;
                        } else {
                          vErrors = null;
                        }
                      }
                    }
                    var valid0 = _errs6 === errors;
                  } else {
                    var valid0 = true;
                  }
                }
              }
            }
          }
        } else {
          validate10.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate10.errors = vErrors;
      return errors === 0;
    }
    exports.FamilyAdult = validate11;
    var formats6 = require_formats().fullFormats["date-time"];
    var pattern0 = new RegExp("Z$", "u");
    function validate11(data, { instancePath = "", parentData, parentDataProperty, rootData = data } = {}) {
      let vErrors = null;
      let errors = 0;
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          let missing0;
          if (data.id === void 0 && (missing0 = "id") || data.schemaVersion === void 0 && (missing0 = "schemaVersion") || data.createdAt === void 0 && (missing0 = "createdAt") || data.updatedAt === void 0 && (missing0 = "updatedAt")) {
            validate11.errors = [{ instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: missing0 }, message: "must have required property '" + missing0 + "'" }];
            return false;
          } else {
            const _errs1 = errors;
            for (const key0 in data) {
              if (!(key0 === "id" || key0 === "schemaVersion" || key0 === "createdAt" || key0 === "updatedAt")) {
                validate11.errors = [{ instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" }];
                return false;
                break;
              }
            }
            if (_errs1 === errors) {
              if (data.id !== void 0) {
                let data0 = data.id;
                const _errs2 = errors;
                if (errors === _errs2) {
                  if (errors === _errs2) {
                    if (typeof data0 === "string") {
                      if (func2(data0) > 36) {
                        validate11.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                        return false;
                      } else {
                        if (func2(data0) < 36) {
                          validate11.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                          return false;
                        } else {
                          if (!formats0.test(data0)) {
                            validate11.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                            return false;
                          }
                        }
                      }
                    } else {
                      validate11.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                      return false;
                    }
                  }
                }
                var valid0 = _errs2 === errors;
              } else {
                var valid0 = true;
              }
              if (valid0) {
                if (data.schemaVersion !== void 0) {
                  let data1 = data.schemaVersion;
                  const _errs4 = errors;
                  if (!(typeof data1 == "number" && isFinite(data1))) {
                    validate11.errors = [{ instancePath: instancePath + "/schemaVersion", schemaPath: "#/properties/schemaVersion/type", keyword: "type", params: { type: "number" }, message: "must be number" }];
                    return false;
                  }
                  if (1 !== data1) {
                    validate11.errors = [{ instancePath: instancePath + "/schemaVersion", schemaPath: "#/properties/schemaVersion/const", keyword: "const", params: { allowedValue: 1 }, message: "must be equal to constant" }];
                    return false;
                  }
                  var valid0 = _errs4 === errors;
                } else {
                  var valid0 = true;
                }
                if (valid0) {
                  if (data.createdAt !== void 0) {
                    let data2 = data.createdAt;
                    const _errs6 = errors;
                    if (errors === _errs6) {
                      if (errors === _errs6) {
                        if (typeof data2 === "string") {
                          if (func2(data2) > 30) {
                            validate11.errors = [{ instancePath: instancePath + "/createdAt", schemaPath: "#/properties/createdAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                            return false;
                          } else {
                            if (!pattern0.test(data2)) {
                              validate11.errors = [{ instancePath: instancePath + "/createdAt", schemaPath: "#/properties/createdAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                              return false;
                            } else {
                              if (!formats6.validate(data2)) {
                                validate11.errors = [{ instancePath: instancePath + "/createdAt", schemaPath: "#/properties/createdAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                return false;
                              }
                            }
                          }
                        } else {
                          validate11.errors = [{ instancePath: instancePath + "/createdAt", schemaPath: "#/properties/createdAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                          return false;
                        }
                      }
                    }
                    var valid0 = _errs6 === errors;
                  } else {
                    var valid0 = true;
                  }
                  if (valid0) {
                    if (data.updatedAt !== void 0) {
                      let data3 = data.updatedAt;
                      const _errs8 = errors;
                      if (errors === _errs8) {
                        if (errors === _errs8) {
                          if (typeof data3 === "string") {
                            if (func2(data3) > 30) {
                              validate11.errors = [{ instancePath: instancePath + "/updatedAt", schemaPath: "#/properties/updatedAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                              return false;
                            } else {
                              if (!pattern0.test(data3)) {
                                validate11.errors = [{ instancePath: instancePath + "/updatedAt", schemaPath: "#/properties/updatedAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                return false;
                              } else {
                                if (!formats6.validate(data3)) {
                                  validate11.errors = [{ instancePath: instancePath + "/updatedAt", schemaPath: "#/properties/updatedAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                  return false;
                                }
                              }
                            }
                          } else {
                            validate11.errors = [{ instancePath: instancePath + "/updatedAt", schemaPath: "#/properties/updatedAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                            return false;
                          }
                        }
                      }
                      var valid0 = _errs8 === errors;
                    } else {
                      var valid0 = true;
                    }
                  }
                }
              }
            }
          }
        } else {
          validate11.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate11.errors = vErrors;
      return errors === 0;
    }
    exports.ChildProfileInput = validate12;
    var pattern2 = new RegExp("^[^\\s\\u0000-\\u001f\\u007f](?:[^\\u0000-\\u001f\\u007f]*[^\\s\\u0000-\\u001f\\u007f])?$", "u");
    function validate12(data, { instancePath = "", parentData, parentDataProperty, rootData = data } = {}) {
      let vErrors = null;
      let errors = 0;
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          let missing0;
          if (data.nickname === void 0 && (missing0 = "nickname") || data.gradeBand === void 0 && (missing0 = "gradeBand") || data.englishStart === void 0 && (missing0 = "englishStart") || data.avatarId === void 0 && (missing0 = "avatarId")) {
            validate12.errors = [{ instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: missing0 }, message: "must have required property '" + missing0 + "'" }];
            return false;
          } else {
            const _errs1 = errors;
            for (const key0 in data) {
              if (!(key0 === "nickname" || key0 === "gradeBand" || key0 === "englishStart" || key0 === "avatarId")) {
                validate12.errors = [{ instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" }];
                return false;
                break;
              }
            }
            if (_errs1 === errors) {
              if (data.nickname !== void 0) {
                let data0 = data.nickname;
                const _errs2 = errors;
                if (errors === _errs2) {
                  if (typeof data0 === "string") {
                    if (func2(data0) > 20) {
                      validate12.errors = [{ instancePath: instancePath + "/nickname", schemaPath: "#/properties/nickname/maxLength", keyword: "maxLength", params: { limit: 20 }, message: "must NOT have more than 20 characters" }];
                      return false;
                    } else {
                      if (func2(data0) < 1) {
                        validate12.errors = [{ instancePath: instancePath + "/nickname", schemaPath: "#/properties/nickname/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                        return false;
                      } else {
                        if (!pattern2.test(data0)) {
                          validate12.errors = [{ instancePath: instancePath + "/nickname", schemaPath: "#/properties/nickname/pattern", keyword: "pattern", params: { pattern: "^[^\\s\\u0000-\\u001f\\u007f](?:[^\\u0000-\\u001f\\u007f]*[^\\s\\u0000-\\u001f\\u007f])?$" }, message: 'must match pattern "^[^\\s\\u0000-\\u001f\\u007f](?:[^\\u0000-\\u001f\\u007f]*[^\\s\\u0000-\\u001f\\u007f])?$"' }];
                          return false;
                        }
                      }
                    }
                  } else {
                    validate12.errors = [{ instancePath: instancePath + "/nickname", schemaPath: "#/properties/nickname/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                    return false;
                  }
                }
                var valid0 = _errs2 === errors;
              } else {
                var valid0 = true;
              }
              if (valid0) {
                if (data.gradeBand !== void 0) {
                  let data1 = data.gradeBand;
                  const _errs4 = errors;
                  const _errs5 = errors;
                  let valid1 = false;
                  const _errs6 = errors;
                  if (typeof data1 !== "string") {
                    const err0 = { instancePath: instancePath + "/gradeBand", schemaPath: "#/properties/gradeBand/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err0];
                    } else {
                      vErrors.push(err0);
                    }
                    errors++;
                  }
                  if ("1-2" !== data1) {
                    const err1 = { instancePath: instancePath + "/gradeBand", schemaPath: "#/properties/gradeBand/anyOf/0/const", keyword: "const", params: { allowedValue: "1-2" }, message: "must be equal to constant" };
                    if (vErrors === null) {
                      vErrors = [err1];
                    } else {
                      vErrors.push(err1);
                    }
                    errors++;
                  }
                  var _valid0 = _errs6 === errors;
                  valid1 = valid1 || _valid0;
                  if (!valid1) {
                    const _errs8 = errors;
                    if (typeof data1 !== "string") {
                      const err2 = { instancePath: instancePath + "/gradeBand", schemaPath: "#/properties/gradeBand/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                      if (vErrors === null) {
                        vErrors = [err2];
                      } else {
                        vErrors.push(err2);
                      }
                      errors++;
                    }
                    if ("3-4" !== data1) {
                      const err3 = { instancePath: instancePath + "/gradeBand", schemaPath: "#/properties/gradeBand/anyOf/1/const", keyword: "const", params: { allowedValue: "3-4" }, message: "must be equal to constant" };
                      if (vErrors === null) {
                        vErrors = [err3];
                      } else {
                        vErrors.push(err3);
                      }
                      errors++;
                    }
                    var _valid0 = _errs8 === errors;
                    valid1 = valid1 || _valid0;
                    if (!valid1) {
                      const _errs10 = errors;
                      if (typeof data1 !== "string") {
                        const err4 = { instancePath: instancePath + "/gradeBand", schemaPath: "#/properties/gradeBand/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                        if (vErrors === null) {
                          vErrors = [err4];
                        } else {
                          vErrors.push(err4);
                        }
                        errors++;
                      }
                      if ("5-6" !== data1) {
                        const err5 = { instancePath: instancePath + "/gradeBand", schemaPath: "#/properties/gradeBand/anyOf/2/const", keyword: "const", params: { allowedValue: "5-6" }, message: "must be equal to constant" };
                        if (vErrors === null) {
                          vErrors = [err5];
                        } else {
                          vErrors.push(err5);
                        }
                        errors++;
                      }
                      var _valid0 = _errs10 === errors;
                      valid1 = valid1 || _valid0;
                    }
                  }
                  if (!valid1) {
                    const err6 = { instancePath: instancePath + "/gradeBand", schemaPath: "#/properties/gradeBand/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                    if (vErrors === null) {
                      vErrors = [err6];
                    } else {
                      vErrors.push(err6);
                    }
                    errors++;
                    validate12.errors = vErrors;
                    return false;
                  } else {
                    errors = _errs5;
                    if (vErrors !== null) {
                      if (_errs5) {
                        vErrors.length = _errs5;
                      } else {
                        vErrors = null;
                      }
                    }
                  }
                  var valid0 = _errs4 === errors;
                } else {
                  var valid0 = true;
                }
                if (valid0) {
                  if (data.englishStart !== void 0) {
                    let data2 = data.englishStart;
                    const _errs12 = errors;
                    const _errs13 = errors;
                    let valid2 = false;
                    const _errs14 = errors;
                    if (typeof data2 !== "string") {
                      const err7 = { instancePath: instancePath + "/englishStart", schemaPath: "#/properties/englishStart/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                      if (vErrors === null) {
                        vErrors = [err7];
                      } else {
                        vErrors.push(err7);
                      }
                      errors++;
                    }
                    if ("new" !== data2) {
                      const err8 = { instancePath: instancePath + "/englishStart", schemaPath: "#/properties/englishStart/anyOf/0/const", keyword: "const", params: { allowedValue: "new" }, message: "must be equal to constant" };
                      if (vErrors === null) {
                        vErrors = [err8];
                      } else {
                        vErrors.push(err8);
                      }
                      errors++;
                    }
                    var _valid1 = _errs14 === errors;
                    valid2 = valid2 || _valid1;
                    if (!valid2) {
                      const _errs16 = errors;
                      if (typeof data2 !== "string") {
                        const err9 = { instancePath: instancePath + "/englishStart", schemaPath: "#/properties/englishStart/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                        if (vErrors === null) {
                          vErrors = [err9];
                        } else {
                          vErrors.push(err9);
                        }
                        errors++;
                      }
                      if ("words" !== data2) {
                        const err10 = { instancePath: instancePath + "/englishStart", schemaPath: "#/properties/englishStart/anyOf/1/const", keyword: "const", params: { allowedValue: "words" }, message: "must be equal to constant" };
                        if (vErrors === null) {
                          vErrors = [err10];
                        } else {
                          vErrors.push(err10);
                        }
                        errors++;
                      }
                      var _valid1 = _errs16 === errors;
                      valid2 = valid2 || _valid1;
                      if (!valid2) {
                        const _errs18 = errors;
                        if (typeof data2 !== "string") {
                          const err11 = { instancePath: instancePath + "/englishStart", schemaPath: "#/properties/englishStart/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                          if (vErrors === null) {
                            vErrors = [err11];
                          } else {
                            vErrors.push(err11);
                          }
                          errors++;
                        }
                        if ("sentences" !== data2) {
                          const err12 = { instancePath: instancePath + "/englishStart", schemaPath: "#/properties/englishStart/anyOf/2/const", keyword: "const", params: { allowedValue: "sentences" }, message: "must be equal to constant" };
                          if (vErrors === null) {
                            vErrors = [err12];
                          } else {
                            vErrors.push(err12);
                          }
                          errors++;
                        }
                        var _valid1 = _errs18 === errors;
                        valid2 = valid2 || _valid1;
                      }
                    }
                    if (!valid2) {
                      const err13 = { instancePath: instancePath + "/englishStart", schemaPath: "#/properties/englishStart/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                      if (vErrors === null) {
                        vErrors = [err13];
                      } else {
                        vErrors.push(err13);
                      }
                      errors++;
                      validate12.errors = vErrors;
                      return false;
                    } else {
                      errors = _errs13;
                      if (vErrors !== null) {
                        if (_errs13) {
                          vErrors.length = _errs13;
                        } else {
                          vErrors = null;
                        }
                      }
                    }
                    var valid0 = _errs12 === errors;
                  } else {
                    var valid0 = true;
                  }
                  if (valid0) {
                    if (data.avatarId !== void 0) {
                      let data3 = data.avatarId;
                      const _errs20 = errors;
                      const _errs21 = errors;
                      let valid3 = false;
                      const _errs22 = errors;
                      if (typeof data3 !== "string") {
                        const err14 = { instancePath: instancePath + "/avatarId", schemaPath: "#/properties/avatarId/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                        if (vErrors === null) {
                          vErrors = [err14];
                        } else {
                          vErrors.push(err14);
                        }
                        errors++;
                      }
                      if ("cat" !== data3) {
                        const err15 = { instancePath: instancePath + "/avatarId", schemaPath: "#/properties/avatarId/anyOf/0/const", keyword: "const", params: { allowedValue: "cat" }, message: "must be equal to constant" };
                        if (vErrors === null) {
                          vErrors = [err15];
                        } else {
                          vErrors.push(err15);
                        }
                        errors++;
                      }
                      var _valid2 = _errs22 === errors;
                      valid3 = valid3 || _valid2;
                      if (!valid3) {
                        const _errs24 = errors;
                        if (typeof data3 !== "string") {
                          const err16 = { instancePath: instancePath + "/avatarId", schemaPath: "#/properties/avatarId/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                          if (vErrors === null) {
                            vErrors = [err16];
                          } else {
                            vErrors.push(err16);
                          }
                          errors++;
                        }
                        if ("dog" !== data3) {
                          const err17 = { instancePath: instancePath + "/avatarId", schemaPath: "#/properties/avatarId/anyOf/1/const", keyword: "const", params: { allowedValue: "dog" }, message: "must be equal to constant" };
                          if (vErrors === null) {
                            vErrors = [err17];
                          } else {
                            vErrors.push(err17);
                          }
                          errors++;
                        }
                        var _valid2 = _errs24 === errors;
                        valid3 = valid3 || _valid2;
                        if (!valid3) {
                          const _errs26 = errors;
                          if (typeof data3 !== "string") {
                            const err18 = { instancePath: instancePath + "/avatarId", schemaPath: "#/properties/avatarId/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                            if (vErrors === null) {
                              vErrors = [err18];
                            } else {
                              vErrors.push(err18);
                            }
                            errors++;
                          }
                          if ("rabbit" !== data3) {
                            const err19 = { instancePath: instancePath + "/avatarId", schemaPath: "#/properties/avatarId/anyOf/2/const", keyword: "const", params: { allowedValue: "rabbit" }, message: "must be equal to constant" };
                            if (vErrors === null) {
                              vErrors = [err19];
                            } else {
                              vErrors.push(err19);
                            }
                            errors++;
                          }
                          var _valid2 = _errs26 === errors;
                          valid3 = valid3 || _valid2;
                          if (!valid3) {
                            const _errs28 = errors;
                            if (typeof data3 !== "string") {
                              const err20 = { instancePath: instancePath + "/avatarId", schemaPath: "#/properties/avatarId/anyOf/3/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                              if (vErrors === null) {
                                vErrors = [err20];
                              } else {
                                vErrors.push(err20);
                              }
                              errors++;
                            }
                            if ("bear" !== data3) {
                              const err21 = { instancePath: instancePath + "/avatarId", schemaPath: "#/properties/avatarId/anyOf/3/const", keyword: "const", params: { allowedValue: "bear" }, message: "must be equal to constant" };
                              if (vErrors === null) {
                                vErrors = [err21];
                              } else {
                                vErrors.push(err21);
                              }
                              errors++;
                            }
                            var _valid2 = _errs28 === errors;
                            valid3 = valid3 || _valid2;
                            if (!valid3) {
                              const _errs30 = errors;
                              if (typeof data3 !== "string") {
                                const err22 = { instancePath: instancePath + "/avatarId", schemaPath: "#/properties/avatarId/anyOf/4/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                if (vErrors === null) {
                                  vErrors = [err22];
                                } else {
                                  vErrors.push(err22);
                                }
                                errors++;
                              }
                              if ("fox" !== data3) {
                                const err23 = { instancePath: instancePath + "/avatarId", schemaPath: "#/properties/avatarId/anyOf/4/const", keyword: "const", params: { allowedValue: "fox" }, message: "must be equal to constant" };
                                if (vErrors === null) {
                                  vErrors = [err23];
                                } else {
                                  vErrors.push(err23);
                                }
                                errors++;
                              }
                              var _valid2 = _errs30 === errors;
                              valid3 = valid3 || _valid2;
                              if (!valid3) {
                                const _errs32 = errors;
                                if (typeof data3 !== "string") {
                                  const err24 = { instancePath: instancePath + "/avatarId", schemaPath: "#/properties/avatarId/anyOf/5/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                  if (vErrors === null) {
                                    vErrors = [err24];
                                  } else {
                                    vErrors.push(err24);
                                  }
                                  errors++;
                                }
                                if ("owl" !== data3) {
                                  const err25 = { instancePath: instancePath + "/avatarId", schemaPath: "#/properties/avatarId/anyOf/5/const", keyword: "const", params: { allowedValue: "owl" }, message: "must be equal to constant" };
                                  if (vErrors === null) {
                                    vErrors = [err25];
                                  } else {
                                    vErrors.push(err25);
                                  }
                                  errors++;
                                }
                                var _valid2 = _errs32 === errors;
                                valid3 = valid3 || _valid2;
                              }
                            }
                          }
                        }
                      }
                      if (!valid3) {
                        const err26 = { instancePath: instancePath + "/avatarId", schemaPath: "#/properties/avatarId/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                        if (vErrors === null) {
                          vErrors = [err26];
                        } else {
                          vErrors.push(err26);
                        }
                        errors++;
                        validate12.errors = vErrors;
                        return false;
                      } else {
                        errors = _errs21;
                        if (vErrors !== null) {
                          if (_errs21) {
                            vErrors.length = _errs21;
                          } else {
                            vErrors = null;
                          }
                        }
                      }
                      var valid0 = _errs20 === errors;
                    } else {
                      var valid0 = true;
                    }
                  }
                }
              }
            }
          }
        } else {
          validate12.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate12.errors = vErrors;
      return errors === 0;
    }
    exports.FamilySnapshot = validate13;
    var schema14 = { "type": "object", "required": ["id", "schemaVersion", "revision", "createdAt", "updatedAt", "guardianDeclaredAt", "adults", "consents", "children"], "properties": { "id": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "schemaVersion": { "type": "number", "const": 2 }, "revision": { "type": "integer", "minimum": 1, "maximum": 9007199254740991 }, "createdAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, "updatedAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, "guardianDeclaredAt": { "anyOf": [{ "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, { "type": "null" }] }, "adults": { "type": "array", "items": { "type": "object", "required": ["id", "schemaVersion", "createdAt", "updatedAt"], "properties": { "id": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "schemaVersion": { "type": "number", "const": 1 }, "createdAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, "updatedAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 } }, "additionalProperties": false }, "minItems": 1, "uniqueItems": true }, "consents": { "type": "object", "required": ["learningRecords", "adultVoice", "artworkSharing"], "properties": { "learningRecords": { "type": "object", "required": ["granted", "policyVersion", "changedAt"], "properties": { "granted": { "type": "boolean" }, "policyVersion": { "anyOf": [{ "type": "string", "minLength": 1, "maxLength": 80 }, { "type": "null" }] }, "changedAt": { "anyOf": [{ "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, { "type": "null" }] } }, "additionalProperties": false }, "adultVoice": { "type": "object", "required": ["granted", "policyVersion", "changedAt"], "properties": { "granted": { "type": "boolean" }, "policyVersion": { "anyOf": [{ "type": "string", "minLength": 1, "maxLength": 80 }, { "type": "null" }] }, "changedAt": { "anyOf": [{ "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, { "type": "null" }] } }, "additionalProperties": false }, "artworkSharing": { "type": "object", "required": ["granted", "policyVersion", "changedAt"], "properties": { "granted": { "type": "boolean" }, "policyVersion": { "anyOf": [{ "type": "string", "minLength": 1, "maxLength": 80 }, { "type": "null" }] }, "changedAt": { "anyOf": [{ "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, { "type": "null" }] } }, "additionalProperties": false } }, "additionalProperties": false }, "children": { "type": "array", "items": { "type": "object", "required": ["nickname", "gradeBand", "englishStart", "avatarId", "id", "familyId", "schemaVersion", "revision", "createdAt", "updatedAt"], "properties": { "nickname": { "type": "string", "minLength": 1, "maxLength": 20, "pattern": "^[^\\s\\u0000-\\u001f\\u007f](?:[^\\u0000-\\u001f\\u007f]*[^\\s\\u0000-\\u001f\\u007f])?$" }, "gradeBand": { "anyOf": [{ "type": "string", "const": "1-2" }, { "type": "string", "const": "3-4" }, { "type": "string", "const": "5-6" }] }, "englishStart": { "anyOf": [{ "type": "string", "const": "new" }, { "type": "string", "const": "words" }, { "type": "string", "const": "sentences" }] }, "avatarId": { "anyOf": [{ "type": "string", "const": "cat" }, { "type": "string", "const": "dog" }, { "type": "string", "const": "rabbit" }, { "type": "string", "const": "bear" }, { "type": "string", "const": "fox" }, { "type": "string", "const": "owl" }] }, "id": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "familyId": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "schemaVersion": { "type": "number", "const": 2 }, "revision": { "type": "integer", "minimum": 1, "maximum": 9007199254740991 }, "createdAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, "updatedAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 } }, "additionalProperties": false } } }, "additionalProperties": false };
    var func12 = Object.prototype.hasOwnProperty;
    var func0 = require_equal().default;
    function validate13(data, { instancePath = "", parentData, parentDataProperty, rootData = data } = {}) {
      let vErrors = null;
      let errors = 0;
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          let missing0;
          if (data.id === void 0 && (missing0 = "id") || data.schemaVersion === void 0 && (missing0 = "schemaVersion") || data.revision === void 0 && (missing0 = "revision") || data.createdAt === void 0 && (missing0 = "createdAt") || data.updatedAt === void 0 && (missing0 = "updatedAt") || data.guardianDeclaredAt === void 0 && (missing0 = "guardianDeclaredAt") || data.adults === void 0 && (missing0 = "adults") || data.consents === void 0 && (missing0 = "consents") || data.children === void 0 && (missing0 = "children")) {
            validate13.errors = [{ instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: missing0 }, message: "must have required property '" + missing0 + "'" }];
            return false;
          } else {
            const _errs1 = errors;
            for (const key0 in data) {
              if (!func12.call(schema14.properties, key0)) {
                validate13.errors = [{ instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" }];
                return false;
                break;
              }
            }
            if (_errs1 === errors) {
              if (data.id !== void 0) {
                let data0 = data.id;
                const _errs2 = errors;
                if (errors === _errs2) {
                  if (errors === _errs2) {
                    if (typeof data0 === "string") {
                      if (func2(data0) > 36) {
                        validate13.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                        return false;
                      } else {
                        if (func2(data0) < 36) {
                          validate13.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                          return false;
                        } else {
                          if (!formats0.test(data0)) {
                            validate13.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                            return false;
                          }
                        }
                      }
                    } else {
                      validate13.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                      return false;
                    }
                  }
                }
                var valid0 = _errs2 === errors;
              } else {
                var valid0 = true;
              }
              if (valid0) {
                if (data.schemaVersion !== void 0) {
                  let data1 = data.schemaVersion;
                  const _errs4 = errors;
                  if (!(typeof data1 == "number" && isFinite(data1))) {
                    validate13.errors = [{ instancePath: instancePath + "/schemaVersion", schemaPath: "#/properties/schemaVersion/type", keyword: "type", params: { type: "number" }, message: "must be number" }];
                    return false;
                  }
                  if (2 !== data1) {
                    validate13.errors = [{ instancePath: instancePath + "/schemaVersion", schemaPath: "#/properties/schemaVersion/const", keyword: "const", params: { allowedValue: 2 }, message: "must be equal to constant" }];
                    return false;
                  }
                  var valid0 = _errs4 === errors;
                } else {
                  var valid0 = true;
                }
                if (valid0) {
                  if (data.revision !== void 0) {
                    let data2 = data.revision;
                    const _errs6 = errors;
                    if (!(typeof data2 == "number" && (!(data2 % 1) && !isNaN(data2)) && isFinite(data2))) {
                      validate13.errors = [{ instancePath: instancePath + "/revision", schemaPath: "#/properties/revision/type", keyword: "type", params: { type: "integer" }, message: "must be integer" }];
                      return false;
                    }
                    if (errors === _errs6) {
                      if (typeof data2 == "number" && isFinite(data2)) {
                        if (data2 > 9007199254740991 || isNaN(data2)) {
                          validate13.errors = [{ instancePath: instancePath + "/revision", schemaPath: "#/properties/revision/maximum", keyword: "maximum", params: { comparison: "<=", limit: 9007199254740991 }, message: "must be <= 9007199254740991" }];
                          return false;
                        } else {
                          if (data2 < 1 || isNaN(data2)) {
                            validate13.errors = [{ instancePath: instancePath + "/revision", schemaPath: "#/properties/revision/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" }];
                            return false;
                          }
                        }
                      }
                    }
                    var valid0 = _errs6 === errors;
                  } else {
                    var valid0 = true;
                  }
                  if (valid0) {
                    if (data.createdAt !== void 0) {
                      let data3 = data.createdAt;
                      const _errs8 = errors;
                      if (errors === _errs8) {
                        if (errors === _errs8) {
                          if (typeof data3 === "string") {
                            if (func2(data3) > 30) {
                              validate13.errors = [{ instancePath: instancePath + "/createdAt", schemaPath: "#/properties/createdAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                              return false;
                            } else {
                              if (!pattern0.test(data3)) {
                                validate13.errors = [{ instancePath: instancePath + "/createdAt", schemaPath: "#/properties/createdAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                return false;
                              } else {
                                if (!formats6.validate(data3)) {
                                  validate13.errors = [{ instancePath: instancePath + "/createdAt", schemaPath: "#/properties/createdAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                  return false;
                                }
                              }
                            }
                          } else {
                            validate13.errors = [{ instancePath: instancePath + "/createdAt", schemaPath: "#/properties/createdAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                            return false;
                          }
                        }
                      }
                      var valid0 = _errs8 === errors;
                    } else {
                      var valid0 = true;
                    }
                    if (valid0) {
                      if (data.updatedAt !== void 0) {
                        let data4 = data.updatedAt;
                        const _errs10 = errors;
                        if (errors === _errs10) {
                          if (errors === _errs10) {
                            if (typeof data4 === "string") {
                              if (func2(data4) > 30) {
                                validate13.errors = [{ instancePath: instancePath + "/updatedAt", schemaPath: "#/properties/updatedAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                return false;
                              } else {
                                if (!pattern0.test(data4)) {
                                  validate13.errors = [{ instancePath: instancePath + "/updatedAt", schemaPath: "#/properties/updatedAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                  return false;
                                } else {
                                  if (!formats6.validate(data4)) {
                                    validate13.errors = [{ instancePath: instancePath + "/updatedAt", schemaPath: "#/properties/updatedAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                    return false;
                                  }
                                }
                              }
                            } else {
                              validate13.errors = [{ instancePath: instancePath + "/updatedAt", schemaPath: "#/properties/updatedAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                              return false;
                            }
                          }
                        }
                        var valid0 = _errs10 === errors;
                      } else {
                        var valid0 = true;
                      }
                      if (valid0) {
                        if (data.guardianDeclaredAt !== void 0) {
                          let data5 = data.guardianDeclaredAt;
                          const _errs12 = errors;
                          const _errs13 = errors;
                          let valid1 = false;
                          const _errs14 = errors;
                          if (errors === _errs14) {
                            if (errors === _errs14) {
                              if (typeof data5 === "string") {
                                if (func2(data5) > 30) {
                                  const err0 = { instancePath: instancePath + "/guardianDeclaredAt", schemaPath: "#/properties/guardianDeclaredAt/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" };
                                  if (vErrors === null) {
                                    vErrors = [err0];
                                  } else {
                                    vErrors.push(err0);
                                  }
                                  errors++;
                                } else {
                                  if (!pattern0.test(data5)) {
                                    const err1 = { instancePath: instancePath + "/guardianDeclaredAt", schemaPath: "#/properties/guardianDeclaredAt/anyOf/0/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' };
                                    if (vErrors === null) {
                                      vErrors = [err1];
                                    } else {
                                      vErrors.push(err1);
                                    }
                                    errors++;
                                  } else {
                                    if (!formats6.validate(data5)) {
                                      const err2 = { instancePath: instancePath + "/guardianDeclaredAt", schemaPath: "#/properties/guardianDeclaredAt/anyOf/0/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' };
                                      if (vErrors === null) {
                                        vErrors = [err2];
                                      } else {
                                        vErrors.push(err2);
                                      }
                                      errors++;
                                    }
                                  }
                                }
                              } else {
                                const err3 = { instancePath: instancePath + "/guardianDeclaredAt", schemaPath: "#/properties/guardianDeclaredAt/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                if (vErrors === null) {
                                  vErrors = [err3];
                                } else {
                                  vErrors.push(err3);
                                }
                                errors++;
                              }
                            }
                          }
                          var _valid0 = _errs14 === errors;
                          valid1 = valid1 || _valid0;
                          if (!valid1) {
                            const _errs16 = errors;
                            if (data5 !== null) {
                              const err4 = { instancePath: instancePath + "/guardianDeclaredAt", schemaPath: "#/properties/guardianDeclaredAt/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                              if (vErrors === null) {
                                vErrors = [err4];
                              } else {
                                vErrors.push(err4);
                              }
                              errors++;
                            }
                            var _valid0 = _errs16 === errors;
                            valid1 = valid1 || _valid0;
                          }
                          if (!valid1) {
                            const err5 = { instancePath: instancePath + "/guardianDeclaredAt", schemaPath: "#/properties/guardianDeclaredAt/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                            if (vErrors === null) {
                              vErrors = [err5];
                            } else {
                              vErrors.push(err5);
                            }
                            errors++;
                            validate13.errors = vErrors;
                            return false;
                          } else {
                            errors = _errs13;
                            if (vErrors !== null) {
                              if (_errs13) {
                                vErrors.length = _errs13;
                              } else {
                                vErrors = null;
                              }
                            }
                          }
                          var valid0 = _errs12 === errors;
                        } else {
                          var valid0 = true;
                        }
                        if (valid0) {
                          if (data.adults !== void 0) {
                            let data6 = data.adults;
                            const _errs18 = errors;
                            if (errors === _errs18) {
                              if (Array.isArray(data6)) {
                                if (data6.length < 1) {
                                  validate13.errors = [{ instancePath: instancePath + "/adults", schemaPath: "#/properties/adults/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" }];
                                  return false;
                                } else {
                                  var valid2 = true;
                                  const len0 = data6.length;
                                  for (let i0 = 0; i0 < len0; i0++) {
                                    let data7 = data6[i0];
                                    const _errs20 = errors;
                                    if (errors === _errs20) {
                                      if (data7 && typeof data7 == "object" && !Array.isArray(data7)) {
                                        let missing1;
                                        if (data7.id === void 0 && (missing1 = "id") || data7.schemaVersion === void 0 && (missing1 = "schemaVersion") || data7.createdAt === void 0 && (missing1 = "createdAt") || data7.updatedAt === void 0 && (missing1 = "updatedAt")) {
                                          validate13.errors = [{ instancePath: instancePath + "/adults/" + i0, schemaPath: "#/properties/adults/items/required", keyword: "required", params: { missingProperty: missing1 }, message: "must have required property '" + missing1 + "'" }];
                                          return false;
                                        } else {
                                          const _errs22 = errors;
                                          for (const key1 in data7) {
                                            if (!(key1 === "id" || key1 === "schemaVersion" || key1 === "createdAt" || key1 === "updatedAt")) {
                                              validate13.errors = [{ instancePath: instancePath + "/adults/" + i0, schemaPath: "#/properties/adults/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key1 }, message: "must NOT have additional properties" }];
                                              return false;
                                              break;
                                            }
                                          }
                                          if (_errs22 === errors) {
                                            if (data7.id !== void 0) {
                                              let data8 = data7.id;
                                              const _errs23 = errors;
                                              if (errors === _errs23) {
                                                if (errors === _errs23) {
                                                  if (typeof data8 === "string") {
                                                    if (func2(data8) > 36) {
                                                      validate13.errors = [{ instancePath: instancePath + "/adults/" + i0 + "/id", schemaPath: "#/properties/adults/items/properties/id/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                                                      return false;
                                                    } else {
                                                      if (func2(data8) < 36) {
                                                        validate13.errors = [{ instancePath: instancePath + "/adults/" + i0 + "/id", schemaPath: "#/properties/adults/items/properties/id/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                                                        return false;
                                                      } else {
                                                        if (!formats0.test(data8)) {
                                                          validate13.errors = [{ instancePath: instancePath + "/adults/" + i0 + "/id", schemaPath: "#/properties/adults/items/properties/id/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                                                          return false;
                                                        }
                                                      }
                                                    }
                                                  } else {
                                                    validate13.errors = [{ instancePath: instancePath + "/adults/" + i0 + "/id", schemaPath: "#/properties/adults/items/properties/id/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                    return false;
                                                  }
                                                }
                                              }
                                              var valid3 = _errs23 === errors;
                                            } else {
                                              var valid3 = true;
                                            }
                                            if (valid3) {
                                              if (data7.schemaVersion !== void 0) {
                                                let data9 = data7.schemaVersion;
                                                const _errs25 = errors;
                                                if (!(typeof data9 == "number" && isFinite(data9))) {
                                                  validate13.errors = [{ instancePath: instancePath + "/adults/" + i0 + "/schemaVersion", schemaPath: "#/properties/adults/items/properties/schemaVersion/type", keyword: "type", params: { type: "number" }, message: "must be number" }];
                                                  return false;
                                                }
                                                if (1 !== data9) {
                                                  validate13.errors = [{ instancePath: instancePath + "/adults/" + i0 + "/schemaVersion", schemaPath: "#/properties/adults/items/properties/schemaVersion/const", keyword: "const", params: { allowedValue: 1 }, message: "must be equal to constant" }];
                                                  return false;
                                                }
                                                var valid3 = _errs25 === errors;
                                              } else {
                                                var valid3 = true;
                                              }
                                              if (valid3) {
                                                if (data7.createdAt !== void 0) {
                                                  let data10 = data7.createdAt;
                                                  const _errs27 = errors;
                                                  if (errors === _errs27) {
                                                    if (errors === _errs27) {
                                                      if (typeof data10 === "string") {
                                                        if (func2(data10) > 30) {
                                                          validate13.errors = [{ instancePath: instancePath + "/adults/" + i0 + "/createdAt", schemaPath: "#/properties/adults/items/properties/createdAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                                          return false;
                                                        } else {
                                                          if (!pattern0.test(data10)) {
                                                            validate13.errors = [{ instancePath: instancePath + "/adults/" + i0 + "/createdAt", schemaPath: "#/properties/adults/items/properties/createdAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                                            return false;
                                                          } else {
                                                            if (!formats6.validate(data10)) {
                                                              validate13.errors = [{ instancePath: instancePath + "/adults/" + i0 + "/createdAt", schemaPath: "#/properties/adults/items/properties/createdAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                                              return false;
                                                            }
                                                          }
                                                        }
                                                      } else {
                                                        validate13.errors = [{ instancePath: instancePath + "/adults/" + i0 + "/createdAt", schemaPath: "#/properties/adults/items/properties/createdAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                        return false;
                                                      }
                                                    }
                                                  }
                                                  var valid3 = _errs27 === errors;
                                                } else {
                                                  var valid3 = true;
                                                }
                                                if (valid3) {
                                                  if (data7.updatedAt !== void 0) {
                                                    let data11 = data7.updatedAt;
                                                    const _errs29 = errors;
                                                    if (errors === _errs29) {
                                                      if (errors === _errs29) {
                                                        if (typeof data11 === "string") {
                                                          if (func2(data11) > 30) {
                                                            validate13.errors = [{ instancePath: instancePath + "/adults/" + i0 + "/updatedAt", schemaPath: "#/properties/adults/items/properties/updatedAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                                            return false;
                                                          } else {
                                                            if (!pattern0.test(data11)) {
                                                              validate13.errors = [{ instancePath: instancePath + "/adults/" + i0 + "/updatedAt", schemaPath: "#/properties/adults/items/properties/updatedAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                                              return false;
                                                            } else {
                                                              if (!formats6.validate(data11)) {
                                                                validate13.errors = [{ instancePath: instancePath + "/adults/" + i0 + "/updatedAt", schemaPath: "#/properties/adults/items/properties/updatedAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                                                return false;
                                                              }
                                                            }
                                                          }
                                                        } else {
                                                          validate13.errors = [{ instancePath: instancePath + "/adults/" + i0 + "/updatedAt", schemaPath: "#/properties/adults/items/properties/updatedAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                          return false;
                                                        }
                                                      }
                                                    }
                                                    var valid3 = _errs29 === errors;
                                                  } else {
                                                    var valid3 = true;
                                                  }
                                                }
                                              }
                                            }
                                          }
                                        }
                                      } else {
                                        validate13.errors = [{ instancePath: instancePath + "/adults/" + i0, schemaPath: "#/properties/adults/items/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                                        return false;
                                      }
                                    }
                                    var valid2 = _errs20 === errors;
                                    if (!valid2) {
                                      break;
                                    }
                                  }
                                  if (valid2) {
                                    let i1 = data6.length;
                                    let j0;
                                    if (i1 > 1) {
                                      outer0: for (; i1--; ) {
                                        for (j0 = i1; j0--; ) {
                                          if (func0(data6[i1], data6[j0])) {
                                            validate13.errors = [{ instancePath: instancePath + "/adults", schemaPath: "#/properties/adults/uniqueItems", keyword: "uniqueItems", params: { i: i1, j: j0 }, message: "must NOT have duplicate items (items ## " + j0 + " and " + i1 + " are identical)" }];
                                            return false;
                                            break outer0;
                                          }
                                        }
                                      }
                                    }
                                  }
                                }
                              } else {
                                validate13.errors = [{ instancePath: instancePath + "/adults", schemaPath: "#/properties/adults/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                                return false;
                              }
                            }
                            var valid0 = _errs18 === errors;
                          } else {
                            var valid0 = true;
                          }
                          if (valid0) {
                            if (data.consents !== void 0) {
                              let data12 = data.consents;
                              const _errs31 = errors;
                              if (errors === _errs31) {
                                if (data12 && typeof data12 == "object" && !Array.isArray(data12)) {
                                  let missing2;
                                  if (data12.learningRecords === void 0 && (missing2 = "learningRecords") || data12.adultVoice === void 0 && (missing2 = "adultVoice") || data12.artworkSharing === void 0 && (missing2 = "artworkSharing")) {
                                    validate13.errors = [{ instancePath: instancePath + "/consents", schemaPath: "#/properties/consents/required", keyword: "required", params: { missingProperty: missing2 }, message: "must have required property '" + missing2 + "'" }];
                                    return false;
                                  } else {
                                    const _errs33 = errors;
                                    for (const key2 in data12) {
                                      if (!(key2 === "learningRecords" || key2 === "adultVoice" || key2 === "artworkSharing")) {
                                        validate13.errors = [{ instancePath: instancePath + "/consents", schemaPath: "#/properties/consents/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key2 }, message: "must NOT have additional properties" }];
                                        return false;
                                        break;
                                      }
                                    }
                                    if (_errs33 === errors) {
                                      if (data12.learningRecords !== void 0) {
                                        let data13 = data12.learningRecords;
                                        const _errs34 = errors;
                                        if (errors === _errs34) {
                                          if (data13 && typeof data13 == "object" && !Array.isArray(data13)) {
                                            let missing3;
                                            if (data13.granted === void 0 && (missing3 = "granted") || data13.policyVersion === void 0 && (missing3 = "policyVersion") || data13.changedAt === void 0 && (missing3 = "changedAt")) {
                                              validate13.errors = [{ instancePath: instancePath + "/consents/learningRecords", schemaPath: "#/properties/consents/properties/learningRecords/required", keyword: "required", params: { missingProperty: missing3 }, message: "must have required property '" + missing3 + "'" }];
                                              return false;
                                            } else {
                                              const _errs36 = errors;
                                              for (const key3 in data13) {
                                                if (!(key3 === "granted" || key3 === "policyVersion" || key3 === "changedAt")) {
                                                  validate13.errors = [{ instancePath: instancePath + "/consents/learningRecords", schemaPath: "#/properties/consents/properties/learningRecords/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key3 }, message: "must NOT have additional properties" }];
                                                  return false;
                                                  break;
                                                }
                                              }
                                              if (_errs36 === errors) {
                                                if (data13.granted !== void 0) {
                                                  const _errs37 = errors;
                                                  if (typeof data13.granted !== "boolean") {
                                                    validate13.errors = [{ instancePath: instancePath + "/consents/learningRecords/granted", schemaPath: "#/properties/consents/properties/learningRecords/properties/granted/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" }];
                                                    return false;
                                                  }
                                                  var valid6 = _errs37 === errors;
                                                } else {
                                                  var valid6 = true;
                                                }
                                                if (valid6) {
                                                  if (data13.policyVersion !== void 0) {
                                                    let data15 = data13.policyVersion;
                                                    const _errs39 = errors;
                                                    const _errs40 = errors;
                                                    let valid7 = false;
                                                    const _errs41 = errors;
                                                    if (errors === _errs41) {
                                                      if (typeof data15 === "string") {
                                                        if (func2(data15) > 80) {
                                                          const err6 = { instancePath: instancePath + "/consents/learningRecords/policyVersion", schemaPath: "#/properties/consents/properties/learningRecords/properties/policyVersion/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 80 }, message: "must NOT have more than 80 characters" };
                                                          if (vErrors === null) {
                                                            vErrors = [err6];
                                                          } else {
                                                            vErrors.push(err6);
                                                          }
                                                          errors++;
                                                        } else {
                                                          if (func2(data15) < 1) {
                                                            const err7 = { instancePath: instancePath + "/consents/learningRecords/policyVersion", schemaPath: "#/properties/consents/properties/learningRecords/properties/policyVersion/anyOf/0/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                                                            if (vErrors === null) {
                                                              vErrors = [err7];
                                                            } else {
                                                              vErrors.push(err7);
                                                            }
                                                            errors++;
                                                          }
                                                        }
                                                      } else {
                                                        const err8 = { instancePath: instancePath + "/consents/learningRecords/policyVersion", schemaPath: "#/properties/consents/properties/learningRecords/properties/policyVersion/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                        if (vErrors === null) {
                                                          vErrors = [err8];
                                                        } else {
                                                          vErrors.push(err8);
                                                        }
                                                        errors++;
                                                      }
                                                    }
                                                    var _valid1 = _errs41 === errors;
                                                    valid7 = valid7 || _valid1;
                                                    if (!valid7) {
                                                      const _errs43 = errors;
                                                      if (data15 !== null) {
                                                        const err9 = { instancePath: instancePath + "/consents/learningRecords/policyVersion", schemaPath: "#/properties/consents/properties/learningRecords/properties/policyVersion/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                                                        if (vErrors === null) {
                                                          vErrors = [err9];
                                                        } else {
                                                          vErrors.push(err9);
                                                        }
                                                        errors++;
                                                      }
                                                      var _valid1 = _errs43 === errors;
                                                      valid7 = valid7 || _valid1;
                                                    }
                                                    if (!valid7) {
                                                      const err10 = { instancePath: instancePath + "/consents/learningRecords/policyVersion", schemaPath: "#/properties/consents/properties/learningRecords/properties/policyVersion/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                                      if (vErrors === null) {
                                                        vErrors = [err10];
                                                      } else {
                                                        vErrors.push(err10);
                                                      }
                                                      errors++;
                                                      validate13.errors = vErrors;
                                                      return false;
                                                    } else {
                                                      errors = _errs40;
                                                      if (vErrors !== null) {
                                                        if (_errs40) {
                                                          vErrors.length = _errs40;
                                                        } else {
                                                          vErrors = null;
                                                        }
                                                      }
                                                    }
                                                    var valid6 = _errs39 === errors;
                                                  } else {
                                                    var valid6 = true;
                                                  }
                                                  if (valid6) {
                                                    if (data13.changedAt !== void 0) {
                                                      let data16 = data13.changedAt;
                                                      const _errs45 = errors;
                                                      const _errs46 = errors;
                                                      let valid8 = false;
                                                      const _errs47 = errors;
                                                      if (errors === _errs47) {
                                                        if (errors === _errs47) {
                                                          if (typeof data16 === "string") {
                                                            if (func2(data16) > 30) {
                                                              const err11 = { instancePath: instancePath + "/consents/learningRecords/changedAt", schemaPath: "#/properties/consents/properties/learningRecords/properties/changedAt/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" };
                                                              if (vErrors === null) {
                                                                vErrors = [err11];
                                                              } else {
                                                                vErrors.push(err11);
                                                              }
                                                              errors++;
                                                            } else {
                                                              if (!pattern0.test(data16)) {
                                                                const err12 = { instancePath: instancePath + "/consents/learningRecords/changedAt", schemaPath: "#/properties/consents/properties/learningRecords/properties/changedAt/anyOf/0/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' };
                                                                if (vErrors === null) {
                                                                  vErrors = [err12];
                                                                } else {
                                                                  vErrors.push(err12);
                                                                }
                                                                errors++;
                                                              } else {
                                                                if (!formats6.validate(data16)) {
                                                                  const err13 = { instancePath: instancePath + "/consents/learningRecords/changedAt", schemaPath: "#/properties/consents/properties/learningRecords/properties/changedAt/anyOf/0/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' };
                                                                  if (vErrors === null) {
                                                                    vErrors = [err13];
                                                                  } else {
                                                                    vErrors.push(err13);
                                                                  }
                                                                  errors++;
                                                                }
                                                              }
                                                            }
                                                          } else {
                                                            const err14 = { instancePath: instancePath + "/consents/learningRecords/changedAt", schemaPath: "#/properties/consents/properties/learningRecords/properties/changedAt/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                            if (vErrors === null) {
                                                              vErrors = [err14];
                                                            } else {
                                                              vErrors.push(err14);
                                                            }
                                                            errors++;
                                                          }
                                                        }
                                                      }
                                                      var _valid2 = _errs47 === errors;
                                                      valid8 = valid8 || _valid2;
                                                      if (!valid8) {
                                                        const _errs49 = errors;
                                                        if (data16 !== null) {
                                                          const err15 = { instancePath: instancePath + "/consents/learningRecords/changedAt", schemaPath: "#/properties/consents/properties/learningRecords/properties/changedAt/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                                                          if (vErrors === null) {
                                                            vErrors = [err15];
                                                          } else {
                                                            vErrors.push(err15);
                                                          }
                                                          errors++;
                                                        }
                                                        var _valid2 = _errs49 === errors;
                                                        valid8 = valid8 || _valid2;
                                                      }
                                                      if (!valid8) {
                                                        const err16 = { instancePath: instancePath + "/consents/learningRecords/changedAt", schemaPath: "#/properties/consents/properties/learningRecords/properties/changedAt/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                                        if (vErrors === null) {
                                                          vErrors = [err16];
                                                        } else {
                                                          vErrors.push(err16);
                                                        }
                                                        errors++;
                                                        validate13.errors = vErrors;
                                                        return false;
                                                      } else {
                                                        errors = _errs46;
                                                        if (vErrors !== null) {
                                                          if (_errs46) {
                                                            vErrors.length = _errs46;
                                                          } else {
                                                            vErrors = null;
                                                          }
                                                        }
                                                      }
                                                      var valid6 = _errs45 === errors;
                                                    } else {
                                                      var valid6 = true;
                                                    }
                                                  }
                                                }
                                              }
                                            }
                                          } else {
                                            validate13.errors = [{ instancePath: instancePath + "/consents/learningRecords", schemaPath: "#/properties/consents/properties/learningRecords/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                                            return false;
                                          }
                                        }
                                        var valid5 = _errs34 === errors;
                                      } else {
                                        var valid5 = true;
                                      }
                                      if (valid5) {
                                        if (data12.adultVoice !== void 0) {
                                          let data17 = data12.adultVoice;
                                          const _errs51 = errors;
                                          if (errors === _errs51) {
                                            if (data17 && typeof data17 == "object" && !Array.isArray(data17)) {
                                              let missing4;
                                              if (data17.granted === void 0 && (missing4 = "granted") || data17.policyVersion === void 0 && (missing4 = "policyVersion") || data17.changedAt === void 0 && (missing4 = "changedAt")) {
                                                validate13.errors = [{ instancePath: instancePath + "/consents/adultVoice", schemaPath: "#/properties/consents/properties/adultVoice/required", keyword: "required", params: { missingProperty: missing4 }, message: "must have required property '" + missing4 + "'" }];
                                                return false;
                                              } else {
                                                const _errs53 = errors;
                                                for (const key4 in data17) {
                                                  if (!(key4 === "granted" || key4 === "policyVersion" || key4 === "changedAt")) {
                                                    validate13.errors = [{ instancePath: instancePath + "/consents/adultVoice", schemaPath: "#/properties/consents/properties/adultVoice/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key4 }, message: "must NOT have additional properties" }];
                                                    return false;
                                                    break;
                                                  }
                                                }
                                                if (_errs53 === errors) {
                                                  if (data17.granted !== void 0) {
                                                    const _errs54 = errors;
                                                    if (typeof data17.granted !== "boolean") {
                                                      validate13.errors = [{ instancePath: instancePath + "/consents/adultVoice/granted", schemaPath: "#/properties/consents/properties/adultVoice/properties/granted/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" }];
                                                      return false;
                                                    }
                                                    var valid9 = _errs54 === errors;
                                                  } else {
                                                    var valid9 = true;
                                                  }
                                                  if (valid9) {
                                                    if (data17.policyVersion !== void 0) {
                                                      let data19 = data17.policyVersion;
                                                      const _errs56 = errors;
                                                      const _errs57 = errors;
                                                      let valid10 = false;
                                                      const _errs58 = errors;
                                                      if (errors === _errs58) {
                                                        if (typeof data19 === "string") {
                                                          if (func2(data19) > 80) {
                                                            const err17 = { instancePath: instancePath + "/consents/adultVoice/policyVersion", schemaPath: "#/properties/consents/properties/adultVoice/properties/policyVersion/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 80 }, message: "must NOT have more than 80 characters" };
                                                            if (vErrors === null) {
                                                              vErrors = [err17];
                                                            } else {
                                                              vErrors.push(err17);
                                                            }
                                                            errors++;
                                                          } else {
                                                            if (func2(data19) < 1) {
                                                              const err18 = { instancePath: instancePath + "/consents/adultVoice/policyVersion", schemaPath: "#/properties/consents/properties/adultVoice/properties/policyVersion/anyOf/0/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                                                              if (vErrors === null) {
                                                                vErrors = [err18];
                                                              } else {
                                                                vErrors.push(err18);
                                                              }
                                                              errors++;
                                                            }
                                                          }
                                                        } else {
                                                          const err19 = { instancePath: instancePath + "/consents/adultVoice/policyVersion", schemaPath: "#/properties/consents/properties/adultVoice/properties/policyVersion/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                          if (vErrors === null) {
                                                            vErrors = [err19];
                                                          } else {
                                                            vErrors.push(err19);
                                                          }
                                                          errors++;
                                                        }
                                                      }
                                                      var _valid3 = _errs58 === errors;
                                                      valid10 = valid10 || _valid3;
                                                      if (!valid10) {
                                                        const _errs60 = errors;
                                                        if (data19 !== null) {
                                                          const err20 = { instancePath: instancePath + "/consents/adultVoice/policyVersion", schemaPath: "#/properties/consents/properties/adultVoice/properties/policyVersion/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                                                          if (vErrors === null) {
                                                            vErrors = [err20];
                                                          } else {
                                                            vErrors.push(err20);
                                                          }
                                                          errors++;
                                                        }
                                                        var _valid3 = _errs60 === errors;
                                                        valid10 = valid10 || _valid3;
                                                      }
                                                      if (!valid10) {
                                                        const err21 = { instancePath: instancePath + "/consents/adultVoice/policyVersion", schemaPath: "#/properties/consents/properties/adultVoice/properties/policyVersion/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                                        if (vErrors === null) {
                                                          vErrors = [err21];
                                                        } else {
                                                          vErrors.push(err21);
                                                        }
                                                        errors++;
                                                        validate13.errors = vErrors;
                                                        return false;
                                                      } else {
                                                        errors = _errs57;
                                                        if (vErrors !== null) {
                                                          if (_errs57) {
                                                            vErrors.length = _errs57;
                                                          } else {
                                                            vErrors = null;
                                                          }
                                                        }
                                                      }
                                                      var valid9 = _errs56 === errors;
                                                    } else {
                                                      var valid9 = true;
                                                    }
                                                    if (valid9) {
                                                      if (data17.changedAt !== void 0) {
                                                        let data20 = data17.changedAt;
                                                        const _errs62 = errors;
                                                        const _errs63 = errors;
                                                        let valid11 = false;
                                                        const _errs64 = errors;
                                                        if (errors === _errs64) {
                                                          if (errors === _errs64) {
                                                            if (typeof data20 === "string") {
                                                              if (func2(data20) > 30) {
                                                                const err22 = { instancePath: instancePath + "/consents/adultVoice/changedAt", schemaPath: "#/properties/consents/properties/adultVoice/properties/changedAt/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" };
                                                                if (vErrors === null) {
                                                                  vErrors = [err22];
                                                                } else {
                                                                  vErrors.push(err22);
                                                                }
                                                                errors++;
                                                              } else {
                                                                if (!pattern0.test(data20)) {
                                                                  const err23 = { instancePath: instancePath + "/consents/adultVoice/changedAt", schemaPath: "#/properties/consents/properties/adultVoice/properties/changedAt/anyOf/0/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' };
                                                                  if (vErrors === null) {
                                                                    vErrors = [err23];
                                                                  } else {
                                                                    vErrors.push(err23);
                                                                  }
                                                                  errors++;
                                                                } else {
                                                                  if (!formats6.validate(data20)) {
                                                                    const err24 = { instancePath: instancePath + "/consents/adultVoice/changedAt", schemaPath: "#/properties/consents/properties/adultVoice/properties/changedAt/anyOf/0/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' };
                                                                    if (vErrors === null) {
                                                                      vErrors = [err24];
                                                                    } else {
                                                                      vErrors.push(err24);
                                                                    }
                                                                    errors++;
                                                                  }
                                                                }
                                                              }
                                                            } else {
                                                              const err25 = { instancePath: instancePath + "/consents/adultVoice/changedAt", schemaPath: "#/properties/consents/properties/adultVoice/properties/changedAt/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                              if (vErrors === null) {
                                                                vErrors = [err25];
                                                              } else {
                                                                vErrors.push(err25);
                                                              }
                                                              errors++;
                                                            }
                                                          }
                                                        }
                                                        var _valid4 = _errs64 === errors;
                                                        valid11 = valid11 || _valid4;
                                                        if (!valid11) {
                                                          const _errs66 = errors;
                                                          if (data20 !== null) {
                                                            const err26 = { instancePath: instancePath + "/consents/adultVoice/changedAt", schemaPath: "#/properties/consents/properties/adultVoice/properties/changedAt/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                                                            if (vErrors === null) {
                                                              vErrors = [err26];
                                                            } else {
                                                              vErrors.push(err26);
                                                            }
                                                            errors++;
                                                          }
                                                          var _valid4 = _errs66 === errors;
                                                          valid11 = valid11 || _valid4;
                                                        }
                                                        if (!valid11) {
                                                          const err27 = { instancePath: instancePath + "/consents/adultVoice/changedAt", schemaPath: "#/properties/consents/properties/adultVoice/properties/changedAt/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                                          if (vErrors === null) {
                                                            vErrors = [err27];
                                                          } else {
                                                            vErrors.push(err27);
                                                          }
                                                          errors++;
                                                          validate13.errors = vErrors;
                                                          return false;
                                                        } else {
                                                          errors = _errs63;
                                                          if (vErrors !== null) {
                                                            if (_errs63) {
                                                              vErrors.length = _errs63;
                                                            } else {
                                                              vErrors = null;
                                                            }
                                                          }
                                                        }
                                                        var valid9 = _errs62 === errors;
                                                      } else {
                                                        var valid9 = true;
                                                      }
                                                    }
                                                  }
                                                }
                                              }
                                            } else {
                                              validate13.errors = [{ instancePath: instancePath + "/consents/adultVoice", schemaPath: "#/properties/consents/properties/adultVoice/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                                              return false;
                                            }
                                          }
                                          var valid5 = _errs51 === errors;
                                        } else {
                                          var valid5 = true;
                                        }
                                        if (valid5) {
                                          if (data12.artworkSharing !== void 0) {
                                            let data21 = data12.artworkSharing;
                                            const _errs68 = errors;
                                            if (errors === _errs68) {
                                              if (data21 && typeof data21 == "object" && !Array.isArray(data21)) {
                                                let missing5;
                                                if (data21.granted === void 0 && (missing5 = "granted") || data21.policyVersion === void 0 && (missing5 = "policyVersion") || data21.changedAt === void 0 && (missing5 = "changedAt")) {
                                                  validate13.errors = [{ instancePath: instancePath + "/consents/artworkSharing", schemaPath: "#/properties/consents/properties/artworkSharing/required", keyword: "required", params: { missingProperty: missing5 }, message: "must have required property '" + missing5 + "'" }];
                                                  return false;
                                                } else {
                                                  const _errs70 = errors;
                                                  for (const key5 in data21) {
                                                    if (!(key5 === "granted" || key5 === "policyVersion" || key5 === "changedAt")) {
                                                      validate13.errors = [{ instancePath: instancePath + "/consents/artworkSharing", schemaPath: "#/properties/consents/properties/artworkSharing/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key5 }, message: "must NOT have additional properties" }];
                                                      return false;
                                                      break;
                                                    }
                                                  }
                                                  if (_errs70 === errors) {
                                                    if (data21.granted !== void 0) {
                                                      const _errs71 = errors;
                                                      if (typeof data21.granted !== "boolean") {
                                                        validate13.errors = [{ instancePath: instancePath + "/consents/artworkSharing/granted", schemaPath: "#/properties/consents/properties/artworkSharing/properties/granted/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" }];
                                                        return false;
                                                      }
                                                      var valid12 = _errs71 === errors;
                                                    } else {
                                                      var valid12 = true;
                                                    }
                                                    if (valid12) {
                                                      if (data21.policyVersion !== void 0) {
                                                        let data23 = data21.policyVersion;
                                                        const _errs73 = errors;
                                                        const _errs74 = errors;
                                                        let valid13 = false;
                                                        const _errs75 = errors;
                                                        if (errors === _errs75) {
                                                          if (typeof data23 === "string") {
                                                            if (func2(data23) > 80) {
                                                              const err28 = { instancePath: instancePath + "/consents/artworkSharing/policyVersion", schemaPath: "#/properties/consents/properties/artworkSharing/properties/policyVersion/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 80 }, message: "must NOT have more than 80 characters" };
                                                              if (vErrors === null) {
                                                                vErrors = [err28];
                                                              } else {
                                                                vErrors.push(err28);
                                                              }
                                                              errors++;
                                                            } else {
                                                              if (func2(data23) < 1) {
                                                                const err29 = { instancePath: instancePath + "/consents/artworkSharing/policyVersion", schemaPath: "#/properties/consents/properties/artworkSharing/properties/policyVersion/anyOf/0/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                                                                if (vErrors === null) {
                                                                  vErrors = [err29];
                                                                } else {
                                                                  vErrors.push(err29);
                                                                }
                                                                errors++;
                                                              }
                                                            }
                                                          } else {
                                                            const err30 = { instancePath: instancePath + "/consents/artworkSharing/policyVersion", schemaPath: "#/properties/consents/properties/artworkSharing/properties/policyVersion/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                            if (vErrors === null) {
                                                              vErrors = [err30];
                                                            } else {
                                                              vErrors.push(err30);
                                                            }
                                                            errors++;
                                                          }
                                                        }
                                                        var _valid5 = _errs75 === errors;
                                                        valid13 = valid13 || _valid5;
                                                        if (!valid13) {
                                                          const _errs77 = errors;
                                                          if (data23 !== null) {
                                                            const err31 = { instancePath: instancePath + "/consents/artworkSharing/policyVersion", schemaPath: "#/properties/consents/properties/artworkSharing/properties/policyVersion/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                                                            if (vErrors === null) {
                                                              vErrors = [err31];
                                                            } else {
                                                              vErrors.push(err31);
                                                            }
                                                            errors++;
                                                          }
                                                          var _valid5 = _errs77 === errors;
                                                          valid13 = valid13 || _valid5;
                                                        }
                                                        if (!valid13) {
                                                          const err32 = { instancePath: instancePath + "/consents/artworkSharing/policyVersion", schemaPath: "#/properties/consents/properties/artworkSharing/properties/policyVersion/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                                          if (vErrors === null) {
                                                            vErrors = [err32];
                                                          } else {
                                                            vErrors.push(err32);
                                                          }
                                                          errors++;
                                                          validate13.errors = vErrors;
                                                          return false;
                                                        } else {
                                                          errors = _errs74;
                                                          if (vErrors !== null) {
                                                            if (_errs74) {
                                                              vErrors.length = _errs74;
                                                            } else {
                                                              vErrors = null;
                                                            }
                                                          }
                                                        }
                                                        var valid12 = _errs73 === errors;
                                                      } else {
                                                        var valid12 = true;
                                                      }
                                                      if (valid12) {
                                                        if (data21.changedAt !== void 0) {
                                                          let data24 = data21.changedAt;
                                                          const _errs79 = errors;
                                                          const _errs80 = errors;
                                                          let valid14 = false;
                                                          const _errs81 = errors;
                                                          if (errors === _errs81) {
                                                            if (errors === _errs81) {
                                                              if (typeof data24 === "string") {
                                                                if (func2(data24) > 30) {
                                                                  const err33 = { instancePath: instancePath + "/consents/artworkSharing/changedAt", schemaPath: "#/properties/consents/properties/artworkSharing/properties/changedAt/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" };
                                                                  if (vErrors === null) {
                                                                    vErrors = [err33];
                                                                  } else {
                                                                    vErrors.push(err33);
                                                                  }
                                                                  errors++;
                                                                } else {
                                                                  if (!pattern0.test(data24)) {
                                                                    const err34 = { instancePath: instancePath + "/consents/artworkSharing/changedAt", schemaPath: "#/properties/consents/properties/artworkSharing/properties/changedAt/anyOf/0/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' };
                                                                    if (vErrors === null) {
                                                                      vErrors = [err34];
                                                                    } else {
                                                                      vErrors.push(err34);
                                                                    }
                                                                    errors++;
                                                                  } else {
                                                                    if (!formats6.validate(data24)) {
                                                                      const err35 = { instancePath: instancePath + "/consents/artworkSharing/changedAt", schemaPath: "#/properties/consents/properties/artworkSharing/properties/changedAt/anyOf/0/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' };
                                                                      if (vErrors === null) {
                                                                        vErrors = [err35];
                                                                      } else {
                                                                        vErrors.push(err35);
                                                                      }
                                                                      errors++;
                                                                    }
                                                                  }
                                                                }
                                                              } else {
                                                                const err36 = { instancePath: instancePath + "/consents/artworkSharing/changedAt", schemaPath: "#/properties/consents/properties/artworkSharing/properties/changedAt/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                if (vErrors === null) {
                                                                  vErrors = [err36];
                                                                } else {
                                                                  vErrors.push(err36);
                                                                }
                                                                errors++;
                                                              }
                                                            }
                                                          }
                                                          var _valid6 = _errs81 === errors;
                                                          valid14 = valid14 || _valid6;
                                                          if (!valid14) {
                                                            const _errs83 = errors;
                                                            if (data24 !== null) {
                                                              const err37 = { instancePath: instancePath + "/consents/artworkSharing/changedAt", schemaPath: "#/properties/consents/properties/artworkSharing/properties/changedAt/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                                                              if (vErrors === null) {
                                                                vErrors = [err37];
                                                              } else {
                                                                vErrors.push(err37);
                                                              }
                                                              errors++;
                                                            }
                                                            var _valid6 = _errs83 === errors;
                                                            valid14 = valid14 || _valid6;
                                                          }
                                                          if (!valid14) {
                                                            const err38 = { instancePath: instancePath + "/consents/artworkSharing/changedAt", schemaPath: "#/properties/consents/properties/artworkSharing/properties/changedAt/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                                            if (vErrors === null) {
                                                              vErrors = [err38];
                                                            } else {
                                                              vErrors.push(err38);
                                                            }
                                                            errors++;
                                                            validate13.errors = vErrors;
                                                            return false;
                                                          } else {
                                                            errors = _errs80;
                                                            if (vErrors !== null) {
                                                              if (_errs80) {
                                                                vErrors.length = _errs80;
                                                              } else {
                                                                vErrors = null;
                                                              }
                                                            }
                                                          }
                                                          var valid12 = _errs79 === errors;
                                                        } else {
                                                          var valid12 = true;
                                                        }
                                                      }
                                                    }
                                                  }
                                                }
                                              } else {
                                                validate13.errors = [{ instancePath: instancePath + "/consents/artworkSharing", schemaPath: "#/properties/consents/properties/artworkSharing/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                                                return false;
                                              }
                                            }
                                            var valid5 = _errs68 === errors;
                                          } else {
                                            var valid5 = true;
                                          }
                                        }
                                      }
                                    }
                                  }
                                } else {
                                  validate13.errors = [{ instancePath: instancePath + "/consents", schemaPath: "#/properties/consents/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                                  return false;
                                }
                              }
                              var valid0 = _errs31 === errors;
                            } else {
                              var valid0 = true;
                            }
                            if (valid0) {
                              if (data.children !== void 0) {
                                let data25 = data.children;
                                const _errs85 = errors;
                                if (errors === _errs85) {
                                  if (Array.isArray(data25)) {
                                    var valid15 = true;
                                    const len1 = data25.length;
                                    for (let i2 = 0; i2 < len1; i2++) {
                                      let data26 = data25[i2];
                                      const _errs87 = errors;
                                      if (errors === _errs87) {
                                        if (data26 && typeof data26 == "object" && !Array.isArray(data26)) {
                                          let missing6;
                                          if (data26.nickname === void 0 && (missing6 = "nickname") || data26.gradeBand === void 0 && (missing6 = "gradeBand") || data26.englishStart === void 0 && (missing6 = "englishStart") || data26.avatarId === void 0 && (missing6 = "avatarId") || data26.id === void 0 && (missing6 = "id") || data26.familyId === void 0 && (missing6 = "familyId") || data26.schemaVersion === void 0 && (missing6 = "schemaVersion") || data26.revision === void 0 && (missing6 = "revision") || data26.createdAt === void 0 && (missing6 = "createdAt") || data26.updatedAt === void 0 && (missing6 = "updatedAt")) {
                                            validate13.errors = [{ instancePath: instancePath + "/children/" + i2, schemaPath: "#/properties/children/items/required", keyword: "required", params: { missingProperty: missing6 }, message: "must have required property '" + missing6 + "'" }];
                                            return false;
                                          } else {
                                            const _errs89 = errors;
                                            for (const key6 in data26) {
                                              if (!func12.call(schema14.properties.children.items.properties, key6)) {
                                                validate13.errors = [{ instancePath: instancePath + "/children/" + i2, schemaPath: "#/properties/children/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key6 }, message: "must NOT have additional properties" }];
                                                return false;
                                                break;
                                              }
                                            }
                                            if (_errs89 === errors) {
                                              if (data26.nickname !== void 0) {
                                                let data27 = data26.nickname;
                                                const _errs90 = errors;
                                                if (errors === _errs90) {
                                                  if (typeof data27 === "string") {
                                                    if (func2(data27) > 20) {
                                                      validate13.errors = [{ instancePath: instancePath + "/children/" + i2 + "/nickname", schemaPath: "#/properties/children/items/properties/nickname/maxLength", keyword: "maxLength", params: { limit: 20 }, message: "must NOT have more than 20 characters" }];
                                                      return false;
                                                    } else {
                                                      if (func2(data27) < 1) {
                                                        validate13.errors = [{ instancePath: instancePath + "/children/" + i2 + "/nickname", schemaPath: "#/properties/children/items/properties/nickname/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                                        return false;
                                                      } else {
                                                        if (!pattern2.test(data27)) {
                                                          validate13.errors = [{ instancePath: instancePath + "/children/" + i2 + "/nickname", schemaPath: "#/properties/children/items/properties/nickname/pattern", keyword: "pattern", params: { pattern: "^[^\\s\\u0000-\\u001f\\u007f](?:[^\\u0000-\\u001f\\u007f]*[^\\s\\u0000-\\u001f\\u007f])?$" }, message: 'must match pattern "^[^\\s\\u0000-\\u001f\\u007f](?:[^\\u0000-\\u001f\\u007f]*[^\\s\\u0000-\\u001f\\u007f])?$"' }];
                                                          return false;
                                                        }
                                                      }
                                                    }
                                                  } else {
                                                    validate13.errors = [{ instancePath: instancePath + "/children/" + i2 + "/nickname", schemaPath: "#/properties/children/items/properties/nickname/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                    return false;
                                                  }
                                                }
                                                var valid16 = _errs90 === errors;
                                              } else {
                                                var valid16 = true;
                                              }
                                              if (valid16) {
                                                if (data26.gradeBand !== void 0) {
                                                  let data28 = data26.gradeBand;
                                                  const _errs92 = errors;
                                                  const _errs93 = errors;
                                                  let valid17 = false;
                                                  const _errs94 = errors;
                                                  if (typeof data28 !== "string") {
                                                    const err39 = { instancePath: instancePath + "/children/" + i2 + "/gradeBand", schemaPath: "#/properties/children/items/properties/gradeBand/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                    if (vErrors === null) {
                                                      vErrors = [err39];
                                                    } else {
                                                      vErrors.push(err39);
                                                    }
                                                    errors++;
                                                  }
                                                  if ("1-2" !== data28) {
                                                    const err40 = { instancePath: instancePath + "/children/" + i2 + "/gradeBand", schemaPath: "#/properties/children/items/properties/gradeBand/anyOf/0/const", keyword: "const", params: { allowedValue: "1-2" }, message: "must be equal to constant" };
                                                    if (vErrors === null) {
                                                      vErrors = [err40];
                                                    } else {
                                                      vErrors.push(err40);
                                                    }
                                                    errors++;
                                                  }
                                                  var _valid7 = _errs94 === errors;
                                                  valid17 = valid17 || _valid7;
                                                  if (!valid17) {
                                                    const _errs96 = errors;
                                                    if (typeof data28 !== "string") {
                                                      const err41 = { instancePath: instancePath + "/children/" + i2 + "/gradeBand", schemaPath: "#/properties/children/items/properties/gradeBand/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                      if (vErrors === null) {
                                                        vErrors = [err41];
                                                      } else {
                                                        vErrors.push(err41);
                                                      }
                                                      errors++;
                                                    }
                                                    if ("3-4" !== data28) {
                                                      const err42 = { instancePath: instancePath + "/children/" + i2 + "/gradeBand", schemaPath: "#/properties/children/items/properties/gradeBand/anyOf/1/const", keyword: "const", params: { allowedValue: "3-4" }, message: "must be equal to constant" };
                                                      if (vErrors === null) {
                                                        vErrors = [err42];
                                                      } else {
                                                        vErrors.push(err42);
                                                      }
                                                      errors++;
                                                    }
                                                    var _valid7 = _errs96 === errors;
                                                    valid17 = valid17 || _valid7;
                                                    if (!valid17) {
                                                      const _errs98 = errors;
                                                      if (typeof data28 !== "string") {
                                                        const err43 = { instancePath: instancePath + "/children/" + i2 + "/gradeBand", schemaPath: "#/properties/children/items/properties/gradeBand/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                        if (vErrors === null) {
                                                          vErrors = [err43];
                                                        } else {
                                                          vErrors.push(err43);
                                                        }
                                                        errors++;
                                                      }
                                                      if ("5-6" !== data28) {
                                                        const err44 = { instancePath: instancePath + "/children/" + i2 + "/gradeBand", schemaPath: "#/properties/children/items/properties/gradeBand/anyOf/2/const", keyword: "const", params: { allowedValue: "5-6" }, message: "must be equal to constant" };
                                                        if (vErrors === null) {
                                                          vErrors = [err44];
                                                        } else {
                                                          vErrors.push(err44);
                                                        }
                                                        errors++;
                                                      }
                                                      var _valid7 = _errs98 === errors;
                                                      valid17 = valid17 || _valid7;
                                                    }
                                                  }
                                                  if (!valid17) {
                                                    const err45 = { instancePath: instancePath + "/children/" + i2 + "/gradeBand", schemaPath: "#/properties/children/items/properties/gradeBand/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                                    if (vErrors === null) {
                                                      vErrors = [err45];
                                                    } else {
                                                      vErrors.push(err45);
                                                    }
                                                    errors++;
                                                    validate13.errors = vErrors;
                                                    return false;
                                                  } else {
                                                    errors = _errs93;
                                                    if (vErrors !== null) {
                                                      if (_errs93) {
                                                        vErrors.length = _errs93;
                                                      } else {
                                                        vErrors = null;
                                                      }
                                                    }
                                                  }
                                                  var valid16 = _errs92 === errors;
                                                } else {
                                                  var valid16 = true;
                                                }
                                                if (valid16) {
                                                  if (data26.englishStart !== void 0) {
                                                    let data29 = data26.englishStart;
                                                    const _errs100 = errors;
                                                    const _errs101 = errors;
                                                    let valid18 = false;
                                                    const _errs102 = errors;
                                                    if (typeof data29 !== "string") {
                                                      const err46 = { instancePath: instancePath + "/children/" + i2 + "/englishStart", schemaPath: "#/properties/children/items/properties/englishStart/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                      if (vErrors === null) {
                                                        vErrors = [err46];
                                                      } else {
                                                        vErrors.push(err46);
                                                      }
                                                      errors++;
                                                    }
                                                    if ("new" !== data29) {
                                                      const err47 = { instancePath: instancePath + "/children/" + i2 + "/englishStart", schemaPath: "#/properties/children/items/properties/englishStart/anyOf/0/const", keyword: "const", params: { allowedValue: "new" }, message: "must be equal to constant" };
                                                      if (vErrors === null) {
                                                        vErrors = [err47];
                                                      } else {
                                                        vErrors.push(err47);
                                                      }
                                                      errors++;
                                                    }
                                                    var _valid8 = _errs102 === errors;
                                                    valid18 = valid18 || _valid8;
                                                    if (!valid18) {
                                                      const _errs104 = errors;
                                                      if (typeof data29 !== "string") {
                                                        const err48 = { instancePath: instancePath + "/children/" + i2 + "/englishStart", schemaPath: "#/properties/children/items/properties/englishStart/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                        if (vErrors === null) {
                                                          vErrors = [err48];
                                                        } else {
                                                          vErrors.push(err48);
                                                        }
                                                        errors++;
                                                      }
                                                      if ("words" !== data29) {
                                                        const err49 = { instancePath: instancePath + "/children/" + i2 + "/englishStart", schemaPath: "#/properties/children/items/properties/englishStart/anyOf/1/const", keyword: "const", params: { allowedValue: "words" }, message: "must be equal to constant" };
                                                        if (vErrors === null) {
                                                          vErrors = [err49];
                                                        } else {
                                                          vErrors.push(err49);
                                                        }
                                                        errors++;
                                                      }
                                                      var _valid8 = _errs104 === errors;
                                                      valid18 = valid18 || _valid8;
                                                      if (!valid18) {
                                                        const _errs106 = errors;
                                                        if (typeof data29 !== "string") {
                                                          const err50 = { instancePath: instancePath + "/children/" + i2 + "/englishStart", schemaPath: "#/properties/children/items/properties/englishStart/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                          if (vErrors === null) {
                                                            vErrors = [err50];
                                                          } else {
                                                            vErrors.push(err50);
                                                          }
                                                          errors++;
                                                        }
                                                        if ("sentences" !== data29) {
                                                          const err51 = { instancePath: instancePath + "/children/" + i2 + "/englishStart", schemaPath: "#/properties/children/items/properties/englishStart/anyOf/2/const", keyword: "const", params: { allowedValue: "sentences" }, message: "must be equal to constant" };
                                                          if (vErrors === null) {
                                                            vErrors = [err51];
                                                          } else {
                                                            vErrors.push(err51);
                                                          }
                                                          errors++;
                                                        }
                                                        var _valid8 = _errs106 === errors;
                                                        valid18 = valid18 || _valid8;
                                                      }
                                                    }
                                                    if (!valid18) {
                                                      const err52 = { instancePath: instancePath + "/children/" + i2 + "/englishStart", schemaPath: "#/properties/children/items/properties/englishStart/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                                      if (vErrors === null) {
                                                        vErrors = [err52];
                                                      } else {
                                                        vErrors.push(err52);
                                                      }
                                                      errors++;
                                                      validate13.errors = vErrors;
                                                      return false;
                                                    } else {
                                                      errors = _errs101;
                                                      if (vErrors !== null) {
                                                        if (_errs101) {
                                                          vErrors.length = _errs101;
                                                        } else {
                                                          vErrors = null;
                                                        }
                                                      }
                                                    }
                                                    var valid16 = _errs100 === errors;
                                                  } else {
                                                    var valid16 = true;
                                                  }
                                                  if (valid16) {
                                                    if (data26.avatarId !== void 0) {
                                                      let data30 = data26.avatarId;
                                                      const _errs108 = errors;
                                                      const _errs109 = errors;
                                                      let valid19 = false;
                                                      const _errs110 = errors;
                                                      if (typeof data30 !== "string") {
                                                        const err53 = { instancePath: instancePath + "/children/" + i2 + "/avatarId", schemaPath: "#/properties/children/items/properties/avatarId/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                        if (vErrors === null) {
                                                          vErrors = [err53];
                                                        } else {
                                                          vErrors.push(err53);
                                                        }
                                                        errors++;
                                                      }
                                                      if ("cat" !== data30) {
                                                        const err54 = { instancePath: instancePath + "/children/" + i2 + "/avatarId", schemaPath: "#/properties/children/items/properties/avatarId/anyOf/0/const", keyword: "const", params: { allowedValue: "cat" }, message: "must be equal to constant" };
                                                        if (vErrors === null) {
                                                          vErrors = [err54];
                                                        } else {
                                                          vErrors.push(err54);
                                                        }
                                                        errors++;
                                                      }
                                                      var _valid9 = _errs110 === errors;
                                                      valid19 = valid19 || _valid9;
                                                      if (!valid19) {
                                                        const _errs112 = errors;
                                                        if (typeof data30 !== "string") {
                                                          const err55 = { instancePath: instancePath + "/children/" + i2 + "/avatarId", schemaPath: "#/properties/children/items/properties/avatarId/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                          if (vErrors === null) {
                                                            vErrors = [err55];
                                                          } else {
                                                            vErrors.push(err55);
                                                          }
                                                          errors++;
                                                        }
                                                        if ("dog" !== data30) {
                                                          const err56 = { instancePath: instancePath + "/children/" + i2 + "/avatarId", schemaPath: "#/properties/children/items/properties/avatarId/anyOf/1/const", keyword: "const", params: { allowedValue: "dog" }, message: "must be equal to constant" };
                                                          if (vErrors === null) {
                                                            vErrors = [err56];
                                                          } else {
                                                            vErrors.push(err56);
                                                          }
                                                          errors++;
                                                        }
                                                        var _valid9 = _errs112 === errors;
                                                        valid19 = valid19 || _valid9;
                                                        if (!valid19) {
                                                          const _errs114 = errors;
                                                          if (typeof data30 !== "string") {
                                                            const err57 = { instancePath: instancePath + "/children/" + i2 + "/avatarId", schemaPath: "#/properties/children/items/properties/avatarId/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                            if (vErrors === null) {
                                                              vErrors = [err57];
                                                            } else {
                                                              vErrors.push(err57);
                                                            }
                                                            errors++;
                                                          }
                                                          if ("rabbit" !== data30) {
                                                            const err58 = { instancePath: instancePath + "/children/" + i2 + "/avatarId", schemaPath: "#/properties/children/items/properties/avatarId/anyOf/2/const", keyword: "const", params: { allowedValue: "rabbit" }, message: "must be equal to constant" };
                                                            if (vErrors === null) {
                                                              vErrors = [err58];
                                                            } else {
                                                              vErrors.push(err58);
                                                            }
                                                            errors++;
                                                          }
                                                          var _valid9 = _errs114 === errors;
                                                          valid19 = valid19 || _valid9;
                                                          if (!valid19) {
                                                            const _errs116 = errors;
                                                            if (typeof data30 !== "string") {
                                                              const err59 = { instancePath: instancePath + "/children/" + i2 + "/avatarId", schemaPath: "#/properties/children/items/properties/avatarId/anyOf/3/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                              if (vErrors === null) {
                                                                vErrors = [err59];
                                                              } else {
                                                                vErrors.push(err59);
                                                              }
                                                              errors++;
                                                            }
                                                            if ("bear" !== data30) {
                                                              const err60 = { instancePath: instancePath + "/children/" + i2 + "/avatarId", schemaPath: "#/properties/children/items/properties/avatarId/anyOf/3/const", keyword: "const", params: { allowedValue: "bear" }, message: "must be equal to constant" };
                                                              if (vErrors === null) {
                                                                vErrors = [err60];
                                                              } else {
                                                                vErrors.push(err60);
                                                              }
                                                              errors++;
                                                            }
                                                            var _valid9 = _errs116 === errors;
                                                            valid19 = valid19 || _valid9;
                                                            if (!valid19) {
                                                              const _errs118 = errors;
                                                              if (typeof data30 !== "string") {
                                                                const err61 = { instancePath: instancePath + "/children/" + i2 + "/avatarId", schemaPath: "#/properties/children/items/properties/avatarId/anyOf/4/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                if (vErrors === null) {
                                                                  vErrors = [err61];
                                                                } else {
                                                                  vErrors.push(err61);
                                                                }
                                                                errors++;
                                                              }
                                                              if ("fox" !== data30) {
                                                                const err62 = { instancePath: instancePath + "/children/" + i2 + "/avatarId", schemaPath: "#/properties/children/items/properties/avatarId/anyOf/4/const", keyword: "const", params: { allowedValue: "fox" }, message: "must be equal to constant" };
                                                                if (vErrors === null) {
                                                                  vErrors = [err62];
                                                                } else {
                                                                  vErrors.push(err62);
                                                                }
                                                                errors++;
                                                              }
                                                              var _valid9 = _errs118 === errors;
                                                              valid19 = valid19 || _valid9;
                                                              if (!valid19) {
                                                                const _errs120 = errors;
                                                                if (typeof data30 !== "string") {
                                                                  const err63 = { instancePath: instancePath + "/children/" + i2 + "/avatarId", schemaPath: "#/properties/children/items/properties/avatarId/anyOf/5/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                  if (vErrors === null) {
                                                                    vErrors = [err63];
                                                                  } else {
                                                                    vErrors.push(err63);
                                                                  }
                                                                  errors++;
                                                                }
                                                                if ("owl" !== data30) {
                                                                  const err64 = { instancePath: instancePath + "/children/" + i2 + "/avatarId", schemaPath: "#/properties/children/items/properties/avatarId/anyOf/5/const", keyword: "const", params: { allowedValue: "owl" }, message: "must be equal to constant" };
                                                                  if (vErrors === null) {
                                                                    vErrors = [err64];
                                                                  } else {
                                                                    vErrors.push(err64);
                                                                  }
                                                                  errors++;
                                                                }
                                                                var _valid9 = _errs120 === errors;
                                                                valid19 = valid19 || _valid9;
                                                              }
                                                            }
                                                          }
                                                        }
                                                      }
                                                      if (!valid19) {
                                                        const err65 = { instancePath: instancePath + "/children/" + i2 + "/avatarId", schemaPath: "#/properties/children/items/properties/avatarId/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                                        if (vErrors === null) {
                                                          vErrors = [err65];
                                                        } else {
                                                          vErrors.push(err65);
                                                        }
                                                        errors++;
                                                        validate13.errors = vErrors;
                                                        return false;
                                                      } else {
                                                        errors = _errs109;
                                                        if (vErrors !== null) {
                                                          if (_errs109) {
                                                            vErrors.length = _errs109;
                                                          } else {
                                                            vErrors = null;
                                                          }
                                                        }
                                                      }
                                                      var valid16 = _errs108 === errors;
                                                    } else {
                                                      var valid16 = true;
                                                    }
                                                    if (valid16) {
                                                      if (data26.id !== void 0) {
                                                        let data31 = data26.id;
                                                        const _errs122 = errors;
                                                        if (errors === _errs122) {
                                                          if (errors === _errs122) {
                                                            if (typeof data31 === "string") {
                                                              if (func2(data31) > 36) {
                                                                validate13.errors = [{ instancePath: instancePath + "/children/" + i2 + "/id", schemaPath: "#/properties/children/items/properties/id/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                                                                return false;
                                                              } else {
                                                                if (func2(data31) < 36) {
                                                                  validate13.errors = [{ instancePath: instancePath + "/children/" + i2 + "/id", schemaPath: "#/properties/children/items/properties/id/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                                                                  return false;
                                                                } else {
                                                                  if (!formats0.test(data31)) {
                                                                    validate13.errors = [{ instancePath: instancePath + "/children/" + i2 + "/id", schemaPath: "#/properties/children/items/properties/id/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                                                                    return false;
                                                                  }
                                                                }
                                                              }
                                                            } else {
                                                              validate13.errors = [{ instancePath: instancePath + "/children/" + i2 + "/id", schemaPath: "#/properties/children/items/properties/id/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                              return false;
                                                            }
                                                          }
                                                        }
                                                        var valid16 = _errs122 === errors;
                                                      } else {
                                                        var valid16 = true;
                                                      }
                                                      if (valid16) {
                                                        if (data26.familyId !== void 0) {
                                                          let data32 = data26.familyId;
                                                          const _errs124 = errors;
                                                          if (errors === _errs124) {
                                                            if (errors === _errs124) {
                                                              if (typeof data32 === "string") {
                                                                if (func2(data32) > 36) {
                                                                  validate13.errors = [{ instancePath: instancePath + "/children/" + i2 + "/familyId", schemaPath: "#/properties/children/items/properties/familyId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                                                                  return false;
                                                                } else {
                                                                  if (func2(data32) < 36) {
                                                                    validate13.errors = [{ instancePath: instancePath + "/children/" + i2 + "/familyId", schemaPath: "#/properties/children/items/properties/familyId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                                                                    return false;
                                                                  } else {
                                                                    if (!formats0.test(data32)) {
                                                                      validate13.errors = [{ instancePath: instancePath + "/children/" + i2 + "/familyId", schemaPath: "#/properties/children/items/properties/familyId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                                                                      return false;
                                                                    }
                                                                  }
                                                                }
                                                              } else {
                                                                validate13.errors = [{ instancePath: instancePath + "/children/" + i2 + "/familyId", schemaPath: "#/properties/children/items/properties/familyId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                return false;
                                                              }
                                                            }
                                                          }
                                                          var valid16 = _errs124 === errors;
                                                        } else {
                                                          var valid16 = true;
                                                        }
                                                        if (valid16) {
                                                          if (data26.schemaVersion !== void 0) {
                                                            let data33 = data26.schemaVersion;
                                                            const _errs126 = errors;
                                                            if (!(typeof data33 == "number" && isFinite(data33))) {
                                                              validate13.errors = [{ instancePath: instancePath + "/children/" + i2 + "/schemaVersion", schemaPath: "#/properties/children/items/properties/schemaVersion/type", keyword: "type", params: { type: "number" }, message: "must be number" }];
                                                              return false;
                                                            }
                                                            if (2 !== data33) {
                                                              validate13.errors = [{ instancePath: instancePath + "/children/" + i2 + "/schemaVersion", schemaPath: "#/properties/children/items/properties/schemaVersion/const", keyword: "const", params: { allowedValue: 2 }, message: "must be equal to constant" }];
                                                              return false;
                                                            }
                                                            var valid16 = _errs126 === errors;
                                                          } else {
                                                            var valid16 = true;
                                                          }
                                                          if (valid16) {
                                                            if (data26.revision !== void 0) {
                                                              let data34 = data26.revision;
                                                              const _errs128 = errors;
                                                              if (!(typeof data34 == "number" && (!(data34 % 1) && !isNaN(data34)) && isFinite(data34))) {
                                                                validate13.errors = [{ instancePath: instancePath + "/children/" + i2 + "/revision", schemaPath: "#/properties/children/items/properties/revision/type", keyword: "type", params: { type: "integer" }, message: "must be integer" }];
                                                                return false;
                                                              }
                                                              if (errors === _errs128) {
                                                                if (typeof data34 == "number" && isFinite(data34)) {
                                                                  if (data34 > 9007199254740991 || isNaN(data34)) {
                                                                    validate13.errors = [{ instancePath: instancePath + "/children/" + i2 + "/revision", schemaPath: "#/properties/children/items/properties/revision/maximum", keyword: "maximum", params: { comparison: "<=", limit: 9007199254740991 }, message: "must be <= 9007199254740991" }];
                                                                    return false;
                                                                  } else {
                                                                    if (data34 < 1 || isNaN(data34)) {
                                                                      validate13.errors = [{ instancePath: instancePath + "/children/" + i2 + "/revision", schemaPath: "#/properties/children/items/properties/revision/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" }];
                                                                      return false;
                                                                    }
                                                                  }
                                                                }
                                                              }
                                                              var valid16 = _errs128 === errors;
                                                            } else {
                                                              var valid16 = true;
                                                            }
                                                            if (valid16) {
                                                              if (data26.createdAt !== void 0) {
                                                                let data35 = data26.createdAt;
                                                                const _errs130 = errors;
                                                                if (errors === _errs130) {
                                                                  if (errors === _errs130) {
                                                                    if (typeof data35 === "string") {
                                                                      if (func2(data35) > 30) {
                                                                        validate13.errors = [{ instancePath: instancePath + "/children/" + i2 + "/createdAt", schemaPath: "#/properties/children/items/properties/createdAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                                                        return false;
                                                                      } else {
                                                                        if (!pattern0.test(data35)) {
                                                                          validate13.errors = [{ instancePath: instancePath + "/children/" + i2 + "/createdAt", schemaPath: "#/properties/children/items/properties/createdAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                                                          return false;
                                                                        } else {
                                                                          if (!formats6.validate(data35)) {
                                                                            validate13.errors = [{ instancePath: instancePath + "/children/" + i2 + "/createdAt", schemaPath: "#/properties/children/items/properties/createdAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                                                            return false;
                                                                          }
                                                                        }
                                                                      }
                                                                    } else {
                                                                      validate13.errors = [{ instancePath: instancePath + "/children/" + i2 + "/createdAt", schemaPath: "#/properties/children/items/properties/createdAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                      return false;
                                                                    }
                                                                  }
                                                                }
                                                                var valid16 = _errs130 === errors;
                                                              } else {
                                                                var valid16 = true;
                                                              }
                                                              if (valid16) {
                                                                if (data26.updatedAt !== void 0) {
                                                                  let data36 = data26.updatedAt;
                                                                  const _errs132 = errors;
                                                                  if (errors === _errs132) {
                                                                    if (errors === _errs132) {
                                                                      if (typeof data36 === "string") {
                                                                        if (func2(data36) > 30) {
                                                                          validate13.errors = [{ instancePath: instancePath + "/children/" + i2 + "/updatedAt", schemaPath: "#/properties/children/items/properties/updatedAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                                                          return false;
                                                                        } else {
                                                                          if (!pattern0.test(data36)) {
                                                                            validate13.errors = [{ instancePath: instancePath + "/children/" + i2 + "/updatedAt", schemaPath: "#/properties/children/items/properties/updatedAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                                                            return false;
                                                                          } else {
                                                                            if (!formats6.validate(data36)) {
                                                                              validate13.errors = [{ instancePath: instancePath + "/children/" + i2 + "/updatedAt", schemaPath: "#/properties/children/items/properties/updatedAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                                                              return false;
                                                                            }
                                                                          }
                                                                        }
                                                                      } else {
                                                                        validate13.errors = [{ instancePath: instancePath + "/children/" + i2 + "/updatedAt", schemaPath: "#/properties/children/items/properties/updatedAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                        return false;
                                                                      }
                                                                    }
                                                                  }
                                                                  var valid16 = _errs132 === errors;
                                                                } else {
                                                                  var valid16 = true;
                                                                }
                                                              }
                                                            }
                                                          }
                                                        }
                                                      }
                                                    }
                                                  }
                                                }
                                              }
                                            }
                                          }
                                        } else {
                                          validate13.errors = [{ instancePath: instancePath + "/children/" + i2, schemaPath: "#/properties/children/items/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                                          return false;
                                        }
                                      }
                                      var valid15 = _errs87 === errors;
                                      if (!valid15) {
                                        break;
                                      }
                                    }
                                  } else {
                                    validate13.errors = [{ instancePath: instancePath + "/children", schemaPath: "#/properties/children/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                                    return false;
                                  }
                                }
                                var valid0 = _errs85 === errors;
                              } else {
                                var valid0 = true;
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        } else {
          validate13.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate13.errors = vErrors;
      return errors === 0;
    }
    exports.FamilyCommand = validate14;
    var pattern14 = new RegExp("^\\S+$", "u");
    function validate14(data, { instancePath = "", parentData, parentDataProperty, rootData = data } = {}) {
      let vErrors = null;
      let errors = 0;
      const _errs0 = errors;
      let valid0 = false;
      const _errs1 = errors;
      if (errors === _errs1) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          let missing0;
          if (data.action === void 0 && (missing0 = "action") || data.operationId === void 0 && (missing0 = "operationId")) {
            const err0 = { instancePath, schemaPath: "#/anyOf/0/required", keyword: "required", params: { missingProperty: missing0 }, message: "must have required property '" + missing0 + "'" };
            if (vErrors === null) {
              vErrors = [err0];
            } else {
              vErrors.push(err0);
            }
            errors++;
          } else {
            const _errs3 = errors;
            for (const key0 in data) {
              if (!(key0 === "action" || key0 === "operationId")) {
                const err1 = { instancePath, schemaPath: "#/anyOf/0/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
                if (vErrors === null) {
                  vErrors = [err1];
                } else {
                  vErrors.push(err1);
                }
                errors++;
                break;
              }
            }
            if (_errs3 === errors) {
              if (data.action !== void 0) {
                let data0 = data.action;
                const _errs4 = errors;
                if (typeof data0 !== "string") {
                  const err2 = { instancePath: instancePath + "/action", schemaPath: "#/anyOf/0/properties/action/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                  if (vErrors === null) {
                    vErrors = [err2];
                  } else {
                    vErrors.push(err2);
                  }
                  errors++;
                }
                if ("createFamily" !== data0) {
                  const err3 = { instancePath: instancePath + "/action", schemaPath: "#/anyOf/0/properties/action/const", keyword: "const", params: { allowedValue: "createFamily" }, message: "must be equal to constant" };
                  if (vErrors === null) {
                    vErrors = [err3];
                  } else {
                    vErrors.push(err3);
                  }
                  errors++;
                }
                var valid1 = _errs4 === errors;
              } else {
                var valid1 = true;
              }
              if (valid1) {
                if (data.operationId !== void 0) {
                  let data1 = data.operationId;
                  const _errs6 = errors;
                  if (errors === _errs6) {
                    if (errors === _errs6) {
                      if (typeof data1 === "string") {
                        if (func2(data1) > 36) {
                          const err4 = { instancePath: instancePath + "/operationId", schemaPath: "#/anyOf/0/properties/operationId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" };
                          if (vErrors === null) {
                            vErrors = [err4];
                          } else {
                            vErrors.push(err4);
                          }
                          errors++;
                        } else {
                          if (func2(data1) < 36) {
                            const err5 = { instancePath: instancePath + "/operationId", schemaPath: "#/anyOf/0/properties/operationId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" };
                            if (vErrors === null) {
                              vErrors = [err5];
                            } else {
                              vErrors.push(err5);
                            }
                            errors++;
                          } else {
                            if (!formats0.test(data1)) {
                              const err6 = { instancePath: instancePath + "/operationId", schemaPath: "#/anyOf/0/properties/operationId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
                              if (vErrors === null) {
                                vErrors = [err6];
                              } else {
                                vErrors.push(err6);
                              }
                              errors++;
                            }
                          }
                        }
                      } else {
                        const err7 = { instancePath: instancePath + "/operationId", schemaPath: "#/anyOf/0/properties/operationId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                        if (vErrors === null) {
                          vErrors = [err7];
                        } else {
                          vErrors.push(err7);
                        }
                        errors++;
                      }
                    }
                  }
                  var valid1 = _errs6 === errors;
                } else {
                  var valid1 = true;
                }
              }
            }
          }
        } else {
          const err8 = { instancePath, schemaPath: "#/anyOf/0/type", keyword: "type", params: { type: "object" }, message: "must be object" };
          if (vErrors === null) {
            vErrors = [err8];
          } else {
            vErrors.push(err8);
          }
          errors++;
        }
      }
      var _valid0 = _errs1 === errors;
      valid0 = valid0 || _valid0;
      if (!valid0) {
        const _errs8 = errors;
        if (errors === _errs8) {
          if (data && typeof data == "object" && !Array.isArray(data)) {
            let missing1;
            if (data.operationId === void 0 && (missing1 = "operationId") || data.expectedRevision === void 0 && (missing1 = "expectedRevision") || data.action === void 0 && (missing1 = "action") || data.kind === void 0 && (missing1 = "kind") || data.granted === void 0 && (missing1 = "granted") || data.guardianDeclared === void 0 && (missing1 = "guardianDeclared") || data.policyVersion === void 0 && (missing1 = "policyVersion")) {
              const err9 = { instancePath, schemaPath: "#/anyOf/1/required", keyword: "required", params: { missingProperty: missing1 }, message: "must have required property '" + missing1 + "'" };
              if (vErrors === null) {
                vErrors = [err9];
              } else {
                vErrors.push(err9);
              }
              errors++;
            } else {
              const _errs10 = errors;
              for (const key1 in data) {
                if (!(key1 === "operationId" || key1 === "expectedRevision" || key1 === "action" || key1 === "kind" || key1 === "granted" || key1 === "guardianDeclared" || key1 === "policyVersion")) {
                  const err10 = { instancePath, schemaPath: "#/anyOf/1/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key1 }, message: "must NOT have additional properties" };
                  if (vErrors === null) {
                    vErrors = [err10];
                  } else {
                    vErrors.push(err10);
                  }
                  errors++;
                  break;
                }
              }
              if (_errs10 === errors) {
                if (data.operationId !== void 0) {
                  let data2 = data.operationId;
                  const _errs11 = errors;
                  if (errors === _errs11) {
                    if (errors === _errs11) {
                      if (typeof data2 === "string") {
                        if (func2(data2) > 36) {
                          const err11 = { instancePath: instancePath + "/operationId", schemaPath: "#/anyOf/1/properties/operationId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" };
                          if (vErrors === null) {
                            vErrors = [err11];
                          } else {
                            vErrors.push(err11);
                          }
                          errors++;
                        } else {
                          if (func2(data2) < 36) {
                            const err12 = { instancePath: instancePath + "/operationId", schemaPath: "#/anyOf/1/properties/operationId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" };
                            if (vErrors === null) {
                              vErrors = [err12];
                            } else {
                              vErrors.push(err12);
                            }
                            errors++;
                          } else {
                            if (!formats0.test(data2)) {
                              const err13 = { instancePath: instancePath + "/operationId", schemaPath: "#/anyOf/1/properties/operationId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
                              if (vErrors === null) {
                                vErrors = [err13];
                              } else {
                                vErrors.push(err13);
                              }
                              errors++;
                            }
                          }
                        }
                      } else {
                        const err14 = { instancePath: instancePath + "/operationId", schemaPath: "#/anyOf/1/properties/operationId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                        if (vErrors === null) {
                          vErrors = [err14];
                        } else {
                          vErrors.push(err14);
                        }
                        errors++;
                      }
                    }
                  }
                  var valid2 = _errs11 === errors;
                } else {
                  var valid2 = true;
                }
                if (valid2) {
                  if (data.expectedRevision !== void 0) {
                    let data3 = data.expectedRevision;
                    const _errs13 = errors;
                    if (!(typeof data3 == "number" && (!(data3 % 1) && !isNaN(data3)) && isFinite(data3))) {
                      const err15 = { instancePath: instancePath + "/expectedRevision", schemaPath: "#/anyOf/1/properties/expectedRevision/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
                      if (vErrors === null) {
                        vErrors = [err15];
                      } else {
                        vErrors.push(err15);
                      }
                      errors++;
                    }
                    if (errors === _errs13) {
                      if (typeof data3 == "number" && isFinite(data3)) {
                        if (data3 > 9007199254740991 || isNaN(data3)) {
                          const err16 = { instancePath: instancePath + "/expectedRevision", schemaPath: "#/anyOf/1/properties/expectedRevision/maximum", keyword: "maximum", params: { comparison: "<=", limit: 9007199254740991 }, message: "must be <= 9007199254740991" };
                          if (vErrors === null) {
                            vErrors = [err16];
                          } else {
                            vErrors.push(err16);
                          }
                          errors++;
                        } else {
                          if (data3 < 1 || isNaN(data3)) {
                            const err17 = { instancePath: instancePath + "/expectedRevision", schemaPath: "#/anyOf/1/properties/expectedRevision/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" };
                            if (vErrors === null) {
                              vErrors = [err17];
                            } else {
                              vErrors.push(err17);
                            }
                            errors++;
                          }
                        }
                      }
                    }
                    var valid2 = _errs13 === errors;
                  } else {
                    var valid2 = true;
                  }
                  if (valid2) {
                    if (data.action !== void 0) {
                      let data4 = data.action;
                      const _errs15 = errors;
                      if (typeof data4 !== "string") {
                        const err18 = { instancePath: instancePath + "/action", schemaPath: "#/anyOf/1/properties/action/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                        if (vErrors === null) {
                          vErrors = [err18];
                        } else {
                          vErrors.push(err18);
                        }
                        errors++;
                      }
                      if ("setConsent" !== data4) {
                        const err19 = { instancePath: instancePath + "/action", schemaPath: "#/anyOf/1/properties/action/const", keyword: "const", params: { allowedValue: "setConsent" }, message: "must be equal to constant" };
                        if (vErrors === null) {
                          vErrors = [err19];
                        } else {
                          vErrors.push(err19);
                        }
                        errors++;
                      }
                      var valid2 = _errs15 === errors;
                    } else {
                      var valid2 = true;
                    }
                    if (valid2) {
                      if (data.kind !== void 0) {
                        let data5 = data.kind;
                        const _errs17 = errors;
                        const _errs18 = errors;
                        let valid3 = false;
                        const _errs19 = errors;
                        if (typeof data5 !== "string") {
                          const err20 = { instancePath: instancePath + "/kind", schemaPath: "#/anyOf/1/properties/kind/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                          if (vErrors === null) {
                            vErrors = [err20];
                          } else {
                            vErrors.push(err20);
                          }
                          errors++;
                        }
                        if ("learningRecords" !== data5) {
                          const err21 = { instancePath: instancePath + "/kind", schemaPath: "#/anyOf/1/properties/kind/anyOf/0/const", keyword: "const", params: { allowedValue: "learningRecords" }, message: "must be equal to constant" };
                          if (vErrors === null) {
                            vErrors = [err21];
                          } else {
                            vErrors.push(err21);
                          }
                          errors++;
                        }
                        var _valid1 = _errs19 === errors;
                        valid3 = valid3 || _valid1;
                        if (!valid3) {
                          const _errs21 = errors;
                          if (typeof data5 !== "string") {
                            const err22 = { instancePath: instancePath + "/kind", schemaPath: "#/anyOf/1/properties/kind/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                            if (vErrors === null) {
                              vErrors = [err22];
                            } else {
                              vErrors.push(err22);
                            }
                            errors++;
                          }
                          if ("adultVoice" !== data5) {
                            const err23 = { instancePath: instancePath + "/kind", schemaPath: "#/anyOf/1/properties/kind/anyOf/1/const", keyword: "const", params: { allowedValue: "adultVoice" }, message: "must be equal to constant" };
                            if (vErrors === null) {
                              vErrors = [err23];
                            } else {
                              vErrors.push(err23);
                            }
                            errors++;
                          }
                          var _valid1 = _errs21 === errors;
                          valid3 = valid3 || _valid1;
                          if (!valid3) {
                            const _errs23 = errors;
                            if (typeof data5 !== "string") {
                              const err24 = { instancePath: instancePath + "/kind", schemaPath: "#/anyOf/1/properties/kind/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                              if (vErrors === null) {
                                vErrors = [err24];
                              } else {
                                vErrors.push(err24);
                              }
                              errors++;
                            }
                            if ("artworkSharing" !== data5) {
                              const err25 = { instancePath: instancePath + "/kind", schemaPath: "#/anyOf/1/properties/kind/anyOf/2/const", keyword: "const", params: { allowedValue: "artworkSharing" }, message: "must be equal to constant" };
                              if (vErrors === null) {
                                vErrors = [err25];
                              } else {
                                vErrors.push(err25);
                              }
                              errors++;
                            }
                            var _valid1 = _errs23 === errors;
                            valid3 = valid3 || _valid1;
                          }
                        }
                        if (!valid3) {
                          const err26 = { instancePath: instancePath + "/kind", schemaPath: "#/anyOf/1/properties/kind/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                          if (vErrors === null) {
                            vErrors = [err26];
                          } else {
                            vErrors.push(err26);
                          }
                          errors++;
                        } else {
                          errors = _errs18;
                          if (vErrors !== null) {
                            if (_errs18) {
                              vErrors.length = _errs18;
                            } else {
                              vErrors = null;
                            }
                          }
                        }
                        var valid2 = _errs17 === errors;
                      } else {
                        var valid2 = true;
                      }
                      if (valid2) {
                        if (data.granted !== void 0) {
                          const _errs25 = errors;
                          if (typeof data.granted !== "boolean") {
                            const err27 = { instancePath: instancePath + "/granted", schemaPath: "#/anyOf/1/properties/granted/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
                            if (vErrors === null) {
                              vErrors = [err27];
                            } else {
                              vErrors.push(err27);
                            }
                            errors++;
                          }
                          var valid2 = _errs25 === errors;
                        } else {
                          var valid2 = true;
                        }
                        if (valid2) {
                          if (data.guardianDeclared !== void 0) {
                            const _errs27 = errors;
                            if (typeof data.guardianDeclared !== "boolean") {
                              const err28 = { instancePath: instancePath + "/guardianDeclared", schemaPath: "#/anyOf/1/properties/guardianDeclared/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
                              if (vErrors === null) {
                                vErrors = [err28];
                              } else {
                                vErrors.push(err28);
                              }
                              errors++;
                            }
                            var valid2 = _errs27 === errors;
                          } else {
                            var valid2 = true;
                          }
                          if (valid2) {
                            if (data.policyVersion !== void 0) {
                              let data8 = data.policyVersion;
                              const _errs29 = errors;
                              if (errors === _errs29) {
                                if (typeof data8 === "string") {
                                  if (func2(data8) > 80) {
                                    const err29 = { instancePath: instancePath + "/policyVersion", schemaPath: "#/anyOf/1/properties/policyVersion/maxLength", keyword: "maxLength", params: { limit: 80 }, message: "must NOT have more than 80 characters" };
                                    if (vErrors === null) {
                                      vErrors = [err29];
                                    } else {
                                      vErrors.push(err29);
                                    }
                                    errors++;
                                  } else {
                                    if (func2(data8) < 1) {
                                      const err30 = { instancePath: instancePath + "/policyVersion", schemaPath: "#/anyOf/1/properties/policyVersion/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                                      if (vErrors === null) {
                                        vErrors = [err30];
                                      } else {
                                        vErrors.push(err30);
                                      }
                                      errors++;
                                    } else {
                                      if (!pattern14.test(data8)) {
                                        const err31 = { instancePath: instancePath + "/policyVersion", schemaPath: "#/anyOf/1/properties/policyVersion/pattern", keyword: "pattern", params: { pattern: "^\\S+$" }, message: 'must match pattern "^\\S+$"' };
                                        if (vErrors === null) {
                                          vErrors = [err31];
                                        } else {
                                          vErrors.push(err31);
                                        }
                                        errors++;
                                      }
                                    }
                                  }
                                } else {
                                  const err32 = { instancePath: instancePath + "/policyVersion", schemaPath: "#/anyOf/1/properties/policyVersion/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                  if (vErrors === null) {
                                    vErrors = [err32];
                                  } else {
                                    vErrors.push(err32);
                                  }
                                  errors++;
                                }
                              }
                              var valid2 = _errs29 === errors;
                            } else {
                              var valid2 = true;
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          } else {
            const err33 = { instancePath, schemaPath: "#/anyOf/1/type", keyword: "type", params: { type: "object" }, message: "must be object" };
            if (vErrors === null) {
              vErrors = [err33];
            } else {
              vErrors.push(err33);
            }
            errors++;
          }
        }
        var _valid0 = _errs8 === errors;
        valid0 = valid0 || _valid0;
        if (!valid0) {
          const _errs31 = errors;
          if (errors === _errs31) {
            if (data && typeof data == "object" && !Array.isArray(data)) {
              let missing2;
              if (data.operationId === void 0 && (missing2 = "operationId") || data.expectedRevision === void 0 && (missing2 = "expectedRevision") || data.action === void 0 && (missing2 = "action") || data.profile === void 0 && (missing2 = "profile")) {
                const err34 = { instancePath, schemaPath: "#/anyOf/2/required", keyword: "required", params: { missingProperty: missing2 }, message: "must have required property '" + missing2 + "'" };
                if (vErrors === null) {
                  vErrors = [err34];
                } else {
                  vErrors.push(err34);
                }
                errors++;
              } else {
                const _errs33 = errors;
                for (const key2 in data) {
                  if (!(key2 === "operationId" || key2 === "expectedRevision" || key2 === "action" || key2 === "profile")) {
                    const err35 = { instancePath, schemaPath: "#/anyOf/2/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key2 }, message: "must NOT have additional properties" };
                    if (vErrors === null) {
                      vErrors = [err35];
                    } else {
                      vErrors.push(err35);
                    }
                    errors++;
                    break;
                  }
                }
                if (_errs33 === errors) {
                  if (data.operationId !== void 0) {
                    let data9 = data.operationId;
                    const _errs34 = errors;
                    if (errors === _errs34) {
                      if (errors === _errs34) {
                        if (typeof data9 === "string") {
                          if (func2(data9) > 36) {
                            const err36 = { instancePath: instancePath + "/operationId", schemaPath: "#/anyOf/2/properties/operationId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" };
                            if (vErrors === null) {
                              vErrors = [err36];
                            } else {
                              vErrors.push(err36);
                            }
                            errors++;
                          } else {
                            if (func2(data9) < 36) {
                              const err37 = { instancePath: instancePath + "/operationId", schemaPath: "#/anyOf/2/properties/operationId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" };
                              if (vErrors === null) {
                                vErrors = [err37];
                              } else {
                                vErrors.push(err37);
                              }
                              errors++;
                            } else {
                              if (!formats0.test(data9)) {
                                const err38 = { instancePath: instancePath + "/operationId", schemaPath: "#/anyOf/2/properties/operationId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
                                if (vErrors === null) {
                                  vErrors = [err38];
                                } else {
                                  vErrors.push(err38);
                                }
                                errors++;
                              }
                            }
                          }
                        } else {
                          const err39 = { instancePath: instancePath + "/operationId", schemaPath: "#/anyOf/2/properties/operationId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                          if (vErrors === null) {
                            vErrors = [err39];
                          } else {
                            vErrors.push(err39);
                          }
                          errors++;
                        }
                      }
                    }
                    var valid4 = _errs34 === errors;
                  } else {
                    var valid4 = true;
                  }
                  if (valid4) {
                    if (data.expectedRevision !== void 0) {
                      let data10 = data.expectedRevision;
                      const _errs36 = errors;
                      if (!(typeof data10 == "number" && (!(data10 % 1) && !isNaN(data10)) && isFinite(data10))) {
                        const err40 = { instancePath: instancePath + "/expectedRevision", schemaPath: "#/anyOf/2/properties/expectedRevision/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
                        if (vErrors === null) {
                          vErrors = [err40];
                        } else {
                          vErrors.push(err40);
                        }
                        errors++;
                      }
                      if (errors === _errs36) {
                        if (typeof data10 == "number" && isFinite(data10)) {
                          if (data10 > 9007199254740991 || isNaN(data10)) {
                            const err41 = { instancePath: instancePath + "/expectedRevision", schemaPath: "#/anyOf/2/properties/expectedRevision/maximum", keyword: "maximum", params: { comparison: "<=", limit: 9007199254740991 }, message: "must be <= 9007199254740991" };
                            if (vErrors === null) {
                              vErrors = [err41];
                            } else {
                              vErrors.push(err41);
                            }
                            errors++;
                          } else {
                            if (data10 < 1 || isNaN(data10)) {
                              const err42 = { instancePath: instancePath + "/expectedRevision", schemaPath: "#/anyOf/2/properties/expectedRevision/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" };
                              if (vErrors === null) {
                                vErrors = [err42];
                              } else {
                                vErrors.push(err42);
                              }
                              errors++;
                            }
                          }
                        }
                      }
                      var valid4 = _errs36 === errors;
                    } else {
                      var valid4 = true;
                    }
                    if (valid4) {
                      if (data.action !== void 0) {
                        let data11 = data.action;
                        const _errs38 = errors;
                        if (typeof data11 !== "string") {
                          const err43 = { instancePath: instancePath + "/action", schemaPath: "#/anyOf/2/properties/action/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                          if (vErrors === null) {
                            vErrors = [err43];
                          } else {
                            vErrors.push(err43);
                          }
                          errors++;
                        }
                        if ("createChild" !== data11) {
                          const err44 = { instancePath: instancePath + "/action", schemaPath: "#/anyOf/2/properties/action/const", keyword: "const", params: { allowedValue: "createChild" }, message: "must be equal to constant" };
                          if (vErrors === null) {
                            vErrors = [err44];
                          } else {
                            vErrors.push(err44);
                          }
                          errors++;
                        }
                        var valid4 = _errs38 === errors;
                      } else {
                        var valid4 = true;
                      }
                      if (valid4) {
                        if (data.profile !== void 0) {
                          let data12 = data.profile;
                          const _errs40 = errors;
                          if (errors === _errs40) {
                            if (data12 && typeof data12 == "object" && !Array.isArray(data12)) {
                              let missing3;
                              if (data12.nickname === void 0 && (missing3 = "nickname") || data12.gradeBand === void 0 && (missing3 = "gradeBand") || data12.englishStart === void 0 && (missing3 = "englishStart") || data12.avatarId === void 0 && (missing3 = "avatarId")) {
                                const err45 = { instancePath: instancePath + "/profile", schemaPath: "#/anyOf/2/properties/profile/required", keyword: "required", params: { missingProperty: missing3 }, message: "must have required property '" + missing3 + "'" };
                                if (vErrors === null) {
                                  vErrors = [err45];
                                } else {
                                  vErrors.push(err45);
                                }
                                errors++;
                              } else {
                                const _errs42 = errors;
                                for (const key3 in data12) {
                                  if (!(key3 === "nickname" || key3 === "gradeBand" || key3 === "englishStart" || key3 === "avatarId")) {
                                    const err46 = { instancePath: instancePath + "/profile", schemaPath: "#/anyOf/2/properties/profile/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key3 }, message: "must NOT have additional properties" };
                                    if (vErrors === null) {
                                      vErrors = [err46];
                                    } else {
                                      vErrors.push(err46);
                                    }
                                    errors++;
                                    break;
                                  }
                                }
                                if (_errs42 === errors) {
                                  if (data12.nickname !== void 0) {
                                    let data13 = data12.nickname;
                                    const _errs43 = errors;
                                    if (errors === _errs43) {
                                      if (typeof data13 === "string") {
                                        if (func2(data13) > 20) {
                                          const err47 = { instancePath: instancePath + "/profile/nickname", schemaPath: "#/anyOf/2/properties/profile/properties/nickname/maxLength", keyword: "maxLength", params: { limit: 20 }, message: "must NOT have more than 20 characters" };
                                          if (vErrors === null) {
                                            vErrors = [err47];
                                          } else {
                                            vErrors.push(err47);
                                          }
                                          errors++;
                                        } else {
                                          if (func2(data13) < 1) {
                                            const err48 = { instancePath: instancePath + "/profile/nickname", schemaPath: "#/anyOf/2/properties/profile/properties/nickname/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                                            if (vErrors === null) {
                                              vErrors = [err48];
                                            } else {
                                              vErrors.push(err48);
                                            }
                                            errors++;
                                          } else {
                                            if (!pattern2.test(data13)) {
                                              const err49 = { instancePath: instancePath + "/profile/nickname", schemaPath: "#/anyOf/2/properties/profile/properties/nickname/pattern", keyword: "pattern", params: { pattern: "^[^\\s\\u0000-\\u001f\\u007f](?:[^\\u0000-\\u001f\\u007f]*[^\\s\\u0000-\\u001f\\u007f])?$" }, message: 'must match pattern "^[^\\s\\u0000-\\u001f\\u007f](?:[^\\u0000-\\u001f\\u007f]*[^\\s\\u0000-\\u001f\\u007f])?$"' };
                                              if (vErrors === null) {
                                                vErrors = [err49];
                                              } else {
                                                vErrors.push(err49);
                                              }
                                              errors++;
                                            }
                                          }
                                        }
                                      } else {
                                        const err50 = { instancePath: instancePath + "/profile/nickname", schemaPath: "#/anyOf/2/properties/profile/properties/nickname/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                        if (vErrors === null) {
                                          vErrors = [err50];
                                        } else {
                                          vErrors.push(err50);
                                        }
                                        errors++;
                                      }
                                    }
                                    var valid5 = _errs43 === errors;
                                  } else {
                                    var valid5 = true;
                                  }
                                  if (valid5) {
                                    if (data12.gradeBand !== void 0) {
                                      let data14 = data12.gradeBand;
                                      const _errs45 = errors;
                                      const _errs46 = errors;
                                      let valid6 = false;
                                      const _errs47 = errors;
                                      if (typeof data14 !== "string") {
                                        const err51 = { instancePath: instancePath + "/profile/gradeBand", schemaPath: "#/anyOf/2/properties/profile/properties/gradeBand/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                        if (vErrors === null) {
                                          vErrors = [err51];
                                        } else {
                                          vErrors.push(err51);
                                        }
                                        errors++;
                                      }
                                      if ("1-2" !== data14) {
                                        const err52 = { instancePath: instancePath + "/profile/gradeBand", schemaPath: "#/anyOf/2/properties/profile/properties/gradeBand/anyOf/0/const", keyword: "const", params: { allowedValue: "1-2" }, message: "must be equal to constant" };
                                        if (vErrors === null) {
                                          vErrors = [err52];
                                        } else {
                                          vErrors.push(err52);
                                        }
                                        errors++;
                                      }
                                      var _valid2 = _errs47 === errors;
                                      valid6 = valid6 || _valid2;
                                      if (!valid6) {
                                        const _errs49 = errors;
                                        if (typeof data14 !== "string") {
                                          const err53 = { instancePath: instancePath + "/profile/gradeBand", schemaPath: "#/anyOf/2/properties/profile/properties/gradeBand/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                          if (vErrors === null) {
                                            vErrors = [err53];
                                          } else {
                                            vErrors.push(err53);
                                          }
                                          errors++;
                                        }
                                        if ("3-4" !== data14) {
                                          const err54 = { instancePath: instancePath + "/profile/gradeBand", schemaPath: "#/anyOf/2/properties/profile/properties/gradeBand/anyOf/1/const", keyword: "const", params: { allowedValue: "3-4" }, message: "must be equal to constant" };
                                          if (vErrors === null) {
                                            vErrors = [err54];
                                          } else {
                                            vErrors.push(err54);
                                          }
                                          errors++;
                                        }
                                        var _valid2 = _errs49 === errors;
                                        valid6 = valid6 || _valid2;
                                        if (!valid6) {
                                          const _errs51 = errors;
                                          if (typeof data14 !== "string") {
                                            const err55 = { instancePath: instancePath + "/profile/gradeBand", schemaPath: "#/anyOf/2/properties/profile/properties/gradeBand/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                            if (vErrors === null) {
                                              vErrors = [err55];
                                            } else {
                                              vErrors.push(err55);
                                            }
                                            errors++;
                                          }
                                          if ("5-6" !== data14) {
                                            const err56 = { instancePath: instancePath + "/profile/gradeBand", schemaPath: "#/anyOf/2/properties/profile/properties/gradeBand/anyOf/2/const", keyword: "const", params: { allowedValue: "5-6" }, message: "must be equal to constant" };
                                            if (vErrors === null) {
                                              vErrors = [err56];
                                            } else {
                                              vErrors.push(err56);
                                            }
                                            errors++;
                                          }
                                          var _valid2 = _errs51 === errors;
                                          valid6 = valid6 || _valid2;
                                        }
                                      }
                                      if (!valid6) {
                                        const err57 = { instancePath: instancePath + "/profile/gradeBand", schemaPath: "#/anyOf/2/properties/profile/properties/gradeBand/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                        if (vErrors === null) {
                                          vErrors = [err57];
                                        } else {
                                          vErrors.push(err57);
                                        }
                                        errors++;
                                      } else {
                                        errors = _errs46;
                                        if (vErrors !== null) {
                                          if (_errs46) {
                                            vErrors.length = _errs46;
                                          } else {
                                            vErrors = null;
                                          }
                                        }
                                      }
                                      var valid5 = _errs45 === errors;
                                    } else {
                                      var valid5 = true;
                                    }
                                    if (valid5) {
                                      if (data12.englishStart !== void 0) {
                                        let data15 = data12.englishStart;
                                        const _errs53 = errors;
                                        const _errs54 = errors;
                                        let valid7 = false;
                                        const _errs55 = errors;
                                        if (typeof data15 !== "string") {
                                          const err58 = { instancePath: instancePath + "/profile/englishStart", schemaPath: "#/anyOf/2/properties/profile/properties/englishStart/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                          if (vErrors === null) {
                                            vErrors = [err58];
                                          } else {
                                            vErrors.push(err58);
                                          }
                                          errors++;
                                        }
                                        if ("new" !== data15) {
                                          const err59 = { instancePath: instancePath + "/profile/englishStart", schemaPath: "#/anyOf/2/properties/profile/properties/englishStart/anyOf/0/const", keyword: "const", params: { allowedValue: "new" }, message: "must be equal to constant" };
                                          if (vErrors === null) {
                                            vErrors = [err59];
                                          } else {
                                            vErrors.push(err59);
                                          }
                                          errors++;
                                        }
                                        var _valid3 = _errs55 === errors;
                                        valid7 = valid7 || _valid3;
                                        if (!valid7) {
                                          const _errs57 = errors;
                                          if (typeof data15 !== "string") {
                                            const err60 = { instancePath: instancePath + "/profile/englishStart", schemaPath: "#/anyOf/2/properties/profile/properties/englishStart/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                            if (vErrors === null) {
                                              vErrors = [err60];
                                            } else {
                                              vErrors.push(err60);
                                            }
                                            errors++;
                                          }
                                          if ("words" !== data15) {
                                            const err61 = { instancePath: instancePath + "/profile/englishStart", schemaPath: "#/anyOf/2/properties/profile/properties/englishStart/anyOf/1/const", keyword: "const", params: { allowedValue: "words" }, message: "must be equal to constant" };
                                            if (vErrors === null) {
                                              vErrors = [err61];
                                            } else {
                                              vErrors.push(err61);
                                            }
                                            errors++;
                                          }
                                          var _valid3 = _errs57 === errors;
                                          valid7 = valid7 || _valid3;
                                          if (!valid7) {
                                            const _errs59 = errors;
                                            if (typeof data15 !== "string") {
                                              const err62 = { instancePath: instancePath + "/profile/englishStart", schemaPath: "#/anyOf/2/properties/profile/properties/englishStart/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                              if (vErrors === null) {
                                                vErrors = [err62];
                                              } else {
                                                vErrors.push(err62);
                                              }
                                              errors++;
                                            }
                                            if ("sentences" !== data15) {
                                              const err63 = { instancePath: instancePath + "/profile/englishStart", schemaPath: "#/anyOf/2/properties/profile/properties/englishStart/anyOf/2/const", keyword: "const", params: { allowedValue: "sentences" }, message: "must be equal to constant" };
                                              if (vErrors === null) {
                                                vErrors = [err63];
                                              } else {
                                                vErrors.push(err63);
                                              }
                                              errors++;
                                            }
                                            var _valid3 = _errs59 === errors;
                                            valid7 = valid7 || _valid3;
                                          }
                                        }
                                        if (!valid7) {
                                          const err64 = { instancePath: instancePath + "/profile/englishStart", schemaPath: "#/anyOf/2/properties/profile/properties/englishStart/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                          if (vErrors === null) {
                                            vErrors = [err64];
                                          } else {
                                            vErrors.push(err64);
                                          }
                                          errors++;
                                        } else {
                                          errors = _errs54;
                                          if (vErrors !== null) {
                                            if (_errs54) {
                                              vErrors.length = _errs54;
                                            } else {
                                              vErrors = null;
                                            }
                                          }
                                        }
                                        var valid5 = _errs53 === errors;
                                      } else {
                                        var valid5 = true;
                                      }
                                      if (valid5) {
                                        if (data12.avatarId !== void 0) {
                                          let data16 = data12.avatarId;
                                          const _errs61 = errors;
                                          const _errs62 = errors;
                                          let valid8 = false;
                                          const _errs63 = errors;
                                          if (typeof data16 !== "string") {
                                            const err65 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/2/properties/profile/properties/avatarId/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                            if (vErrors === null) {
                                              vErrors = [err65];
                                            } else {
                                              vErrors.push(err65);
                                            }
                                            errors++;
                                          }
                                          if ("cat" !== data16) {
                                            const err66 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/2/properties/profile/properties/avatarId/anyOf/0/const", keyword: "const", params: { allowedValue: "cat" }, message: "must be equal to constant" };
                                            if (vErrors === null) {
                                              vErrors = [err66];
                                            } else {
                                              vErrors.push(err66);
                                            }
                                            errors++;
                                          }
                                          var _valid4 = _errs63 === errors;
                                          valid8 = valid8 || _valid4;
                                          if (!valid8) {
                                            const _errs65 = errors;
                                            if (typeof data16 !== "string") {
                                              const err67 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/2/properties/profile/properties/avatarId/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                              if (vErrors === null) {
                                                vErrors = [err67];
                                              } else {
                                                vErrors.push(err67);
                                              }
                                              errors++;
                                            }
                                            if ("dog" !== data16) {
                                              const err68 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/2/properties/profile/properties/avatarId/anyOf/1/const", keyword: "const", params: { allowedValue: "dog" }, message: "must be equal to constant" };
                                              if (vErrors === null) {
                                                vErrors = [err68];
                                              } else {
                                                vErrors.push(err68);
                                              }
                                              errors++;
                                            }
                                            var _valid4 = _errs65 === errors;
                                            valid8 = valid8 || _valid4;
                                            if (!valid8) {
                                              const _errs67 = errors;
                                              if (typeof data16 !== "string") {
                                                const err69 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/2/properties/profile/properties/avatarId/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                if (vErrors === null) {
                                                  vErrors = [err69];
                                                } else {
                                                  vErrors.push(err69);
                                                }
                                                errors++;
                                              }
                                              if ("rabbit" !== data16) {
                                                const err70 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/2/properties/profile/properties/avatarId/anyOf/2/const", keyword: "const", params: { allowedValue: "rabbit" }, message: "must be equal to constant" };
                                                if (vErrors === null) {
                                                  vErrors = [err70];
                                                } else {
                                                  vErrors.push(err70);
                                                }
                                                errors++;
                                              }
                                              var _valid4 = _errs67 === errors;
                                              valid8 = valid8 || _valid4;
                                              if (!valid8) {
                                                const _errs69 = errors;
                                                if (typeof data16 !== "string") {
                                                  const err71 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/2/properties/profile/properties/avatarId/anyOf/3/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                  if (vErrors === null) {
                                                    vErrors = [err71];
                                                  } else {
                                                    vErrors.push(err71);
                                                  }
                                                  errors++;
                                                }
                                                if ("bear" !== data16) {
                                                  const err72 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/2/properties/profile/properties/avatarId/anyOf/3/const", keyword: "const", params: { allowedValue: "bear" }, message: "must be equal to constant" };
                                                  if (vErrors === null) {
                                                    vErrors = [err72];
                                                  } else {
                                                    vErrors.push(err72);
                                                  }
                                                  errors++;
                                                }
                                                var _valid4 = _errs69 === errors;
                                                valid8 = valid8 || _valid4;
                                                if (!valid8) {
                                                  const _errs71 = errors;
                                                  if (typeof data16 !== "string") {
                                                    const err73 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/2/properties/profile/properties/avatarId/anyOf/4/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                    if (vErrors === null) {
                                                      vErrors = [err73];
                                                    } else {
                                                      vErrors.push(err73);
                                                    }
                                                    errors++;
                                                  }
                                                  if ("fox" !== data16) {
                                                    const err74 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/2/properties/profile/properties/avatarId/anyOf/4/const", keyword: "const", params: { allowedValue: "fox" }, message: "must be equal to constant" };
                                                    if (vErrors === null) {
                                                      vErrors = [err74];
                                                    } else {
                                                      vErrors.push(err74);
                                                    }
                                                    errors++;
                                                  }
                                                  var _valid4 = _errs71 === errors;
                                                  valid8 = valid8 || _valid4;
                                                  if (!valid8) {
                                                    const _errs73 = errors;
                                                    if (typeof data16 !== "string") {
                                                      const err75 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/2/properties/profile/properties/avatarId/anyOf/5/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                      if (vErrors === null) {
                                                        vErrors = [err75];
                                                      } else {
                                                        vErrors.push(err75);
                                                      }
                                                      errors++;
                                                    }
                                                    if ("owl" !== data16) {
                                                      const err76 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/2/properties/profile/properties/avatarId/anyOf/5/const", keyword: "const", params: { allowedValue: "owl" }, message: "must be equal to constant" };
                                                      if (vErrors === null) {
                                                        vErrors = [err76];
                                                      } else {
                                                        vErrors.push(err76);
                                                      }
                                                      errors++;
                                                    }
                                                    var _valid4 = _errs73 === errors;
                                                    valid8 = valid8 || _valid4;
                                                  }
                                                }
                                              }
                                            }
                                          }
                                          if (!valid8) {
                                            const err77 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/2/properties/profile/properties/avatarId/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                            if (vErrors === null) {
                                              vErrors = [err77];
                                            } else {
                                              vErrors.push(err77);
                                            }
                                            errors++;
                                          } else {
                                            errors = _errs62;
                                            if (vErrors !== null) {
                                              if (_errs62) {
                                                vErrors.length = _errs62;
                                              } else {
                                                vErrors = null;
                                              }
                                            }
                                          }
                                          var valid5 = _errs61 === errors;
                                        } else {
                                          var valid5 = true;
                                        }
                                      }
                                    }
                                  }
                                }
                              }
                            } else {
                              const err78 = { instancePath: instancePath + "/profile", schemaPath: "#/anyOf/2/properties/profile/type", keyword: "type", params: { type: "object" }, message: "must be object" };
                              if (vErrors === null) {
                                vErrors = [err78];
                              } else {
                                vErrors.push(err78);
                              }
                              errors++;
                            }
                          }
                          var valid4 = _errs40 === errors;
                        } else {
                          var valid4 = true;
                        }
                      }
                    }
                  }
                }
              }
            } else {
              const err79 = { instancePath, schemaPath: "#/anyOf/2/type", keyword: "type", params: { type: "object" }, message: "must be object" };
              if (vErrors === null) {
                vErrors = [err79];
              } else {
                vErrors.push(err79);
              }
              errors++;
            }
          }
          var _valid0 = _errs31 === errors;
          valid0 = valid0 || _valid0;
          if (!valid0) {
            const _errs75 = errors;
            if (errors === _errs75) {
              if (data && typeof data == "object" && !Array.isArray(data)) {
                let missing4;
                if (data.operationId === void 0 && (missing4 = "operationId") || data.expectedRevision === void 0 && (missing4 = "expectedRevision") || data.action === void 0 && (missing4 = "action") || data.childId === void 0 && (missing4 = "childId") || data.profile === void 0 && (missing4 = "profile")) {
                  const err80 = { instancePath, schemaPath: "#/anyOf/3/required", keyword: "required", params: { missingProperty: missing4 }, message: "must have required property '" + missing4 + "'" };
                  if (vErrors === null) {
                    vErrors = [err80];
                  } else {
                    vErrors.push(err80);
                  }
                  errors++;
                } else {
                  const _errs77 = errors;
                  for (const key4 in data) {
                    if (!(key4 === "operationId" || key4 === "expectedRevision" || key4 === "action" || key4 === "childId" || key4 === "profile")) {
                      const err81 = { instancePath, schemaPath: "#/anyOf/3/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key4 }, message: "must NOT have additional properties" };
                      if (vErrors === null) {
                        vErrors = [err81];
                      } else {
                        vErrors.push(err81);
                      }
                      errors++;
                      break;
                    }
                  }
                  if (_errs77 === errors) {
                    if (data.operationId !== void 0) {
                      let data17 = data.operationId;
                      const _errs78 = errors;
                      if (errors === _errs78) {
                        if (errors === _errs78) {
                          if (typeof data17 === "string") {
                            if (func2(data17) > 36) {
                              const err82 = { instancePath: instancePath + "/operationId", schemaPath: "#/anyOf/3/properties/operationId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" };
                              if (vErrors === null) {
                                vErrors = [err82];
                              } else {
                                vErrors.push(err82);
                              }
                              errors++;
                            } else {
                              if (func2(data17) < 36) {
                                const err83 = { instancePath: instancePath + "/operationId", schemaPath: "#/anyOf/3/properties/operationId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" };
                                if (vErrors === null) {
                                  vErrors = [err83];
                                } else {
                                  vErrors.push(err83);
                                }
                                errors++;
                              } else {
                                if (!formats0.test(data17)) {
                                  const err84 = { instancePath: instancePath + "/operationId", schemaPath: "#/anyOf/3/properties/operationId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
                                  if (vErrors === null) {
                                    vErrors = [err84];
                                  } else {
                                    vErrors.push(err84);
                                  }
                                  errors++;
                                }
                              }
                            }
                          } else {
                            const err85 = { instancePath: instancePath + "/operationId", schemaPath: "#/anyOf/3/properties/operationId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                            if (vErrors === null) {
                              vErrors = [err85];
                            } else {
                              vErrors.push(err85);
                            }
                            errors++;
                          }
                        }
                      }
                      var valid9 = _errs78 === errors;
                    } else {
                      var valid9 = true;
                    }
                    if (valid9) {
                      if (data.expectedRevision !== void 0) {
                        let data18 = data.expectedRevision;
                        const _errs80 = errors;
                        if (!(typeof data18 == "number" && (!(data18 % 1) && !isNaN(data18)) && isFinite(data18))) {
                          const err86 = { instancePath: instancePath + "/expectedRevision", schemaPath: "#/anyOf/3/properties/expectedRevision/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
                          if (vErrors === null) {
                            vErrors = [err86];
                          } else {
                            vErrors.push(err86);
                          }
                          errors++;
                        }
                        if (errors === _errs80) {
                          if (typeof data18 == "number" && isFinite(data18)) {
                            if (data18 > 9007199254740991 || isNaN(data18)) {
                              const err87 = { instancePath: instancePath + "/expectedRevision", schemaPath: "#/anyOf/3/properties/expectedRevision/maximum", keyword: "maximum", params: { comparison: "<=", limit: 9007199254740991 }, message: "must be <= 9007199254740991" };
                              if (vErrors === null) {
                                vErrors = [err87];
                              } else {
                                vErrors.push(err87);
                              }
                              errors++;
                            } else {
                              if (data18 < 1 || isNaN(data18)) {
                                const err88 = { instancePath: instancePath + "/expectedRevision", schemaPath: "#/anyOf/3/properties/expectedRevision/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" };
                                if (vErrors === null) {
                                  vErrors = [err88];
                                } else {
                                  vErrors.push(err88);
                                }
                                errors++;
                              }
                            }
                          }
                        }
                        var valid9 = _errs80 === errors;
                      } else {
                        var valid9 = true;
                      }
                      if (valid9) {
                        if (data.action !== void 0) {
                          let data19 = data.action;
                          const _errs82 = errors;
                          if (typeof data19 !== "string") {
                            const err89 = { instancePath: instancePath + "/action", schemaPath: "#/anyOf/3/properties/action/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                            if (vErrors === null) {
                              vErrors = [err89];
                            } else {
                              vErrors.push(err89);
                            }
                            errors++;
                          }
                          if ("updateChild" !== data19) {
                            const err90 = { instancePath: instancePath + "/action", schemaPath: "#/anyOf/3/properties/action/const", keyword: "const", params: { allowedValue: "updateChild" }, message: "must be equal to constant" };
                            if (vErrors === null) {
                              vErrors = [err90];
                            } else {
                              vErrors.push(err90);
                            }
                            errors++;
                          }
                          var valid9 = _errs82 === errors;
                        } else {
                          var valid9 = true;
                        }
                        if (valid9) {
                          if (data.childId !== void 0) {
                            let data20 = data.childId;
                            const _errs84 = errors;
                            if (errors === _errs84) {
                              if (errors === _errs84) {
                                if (typeof data20 === "string") {
                                  if (func2(data20) > 36) {
                                    const err91 = { instancePath: instancePath + "/childId", schemaPath: "#/anyOf/3/properties/childId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" };
                                    if (vErrors === null) {
                                      vErrors = [err91];
                                    } else {
                                      vErrors.push(err91);
                                    }
                                    errors++;
                                  } else {
                                    if (func2(data20) < 36) {
                                      const err92 = { instancePath: instancePath + "/childId", schemaPath: "#/anyOf/3/properties/childId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" };
                                      if (vErrors === null) {
                                        vErrors = [err92];
                                      } else {
                                        vErrors.push(err92);
                                      }
                                      errors++;
                                    } else {
                                      if (!formats0.test(data20)) {
                                        const err93 = { instancePath: instancePath + "/childId", schemaPath: "#/anyOf/3/properties/childId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
                                        if (vErrors === null) {
                                          vErrors = [err93];
                                        } else {
                                          vErrors.push(err93);
                                        }
                                        errors++;
                                      }
                                    }
                                  }
                                } else {
                                  const err94 = { instancePath: instancePath + "/childId", schemaPath: "#/anyOf/3/properties/childId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                  if (vErrors === null) {
                                    vErrors = [err94];
                                  } else {
                                    vErrors.push(err94);
                                  }
                                  errors++;
                                }
                              }
                            }
                            var valid9 = _errs84 === errors;
                          } else {
                            var valid9 = true;
                          }
                          if (valid9) {
                            if (data.profile !== void 0) {
                              let data21 = data.profile;
                              const _errs86 = errors;
                              if (errors === _errs86) {
                                if (data21 && typeof data21 == "object" && !Array.isArray(data21)) {
                                  let missing5;
                                  if (data21.nickname === void 0 && (missing5 = "nickname") || data21.gradeBand === void 0 && (missing5 = "gradeBand") || data21.englishStart === void 0 && (missing5 = "englishStart") || data21.avatarId === void 0 && (missing5 = "avatarId")) {
                                    const err95 = { instancePath: instancePath + "/profile", schemaPath: "#/anyOf/3/properties/profile/required", keyword: "required", params: { missingProperty: missing5 }, message: "must have required property '" + missing5 + "'" };
                                    if (vErrors === null) {
                                      vErrors = [err95];
                                    } else {
                                      vErrors.push(err95);
                                    }
                                    errors++;
                                  } else {
                                    const _errs88 = errors;
                                    for (const key5 in data21) {
                                      if (!(key5 === "nickname" || key5 === "gradeBand" || key5 === "englishStart" || key5 === "avatarId")) {
                                        const err96 = { instancePath: instancePath + "/profile", schemaPath: "#/anyOf/3/properties/profile/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key5 }, message: "must NOT have additional properties" };
                                        if (vErrors === null) {
                                          vErrors = [err96];
                                        } else {
                                          vErrors.push(err96);
                                        }
                                        errors++;
                                        break;
                                      }
                                    }
                                    if (_errs88 === errors) {
                                      if (data21.nickname !== void 0) {
                                        let data22 = data21.nickname;
                                        const _errs89 = errors;
                                        if (errors === _errs89) {
                                          if (typeof data22 === "string") {
                                            if (func2(data22) > 20) {
                                              const err97 = { instancePath: instancePath + "/profile/nickname", schemaPath: "#/anyOf/3/properties/profile/properties/nickname/maxLength", keyword: "maxLength", params: { limit: 20 }, message: "must NOT have more than 20 characters" };
                                              if (vErrors === null) {
                                                vErrors = [err97];
                                              } else {
                                                vErrors.push(err97);
                                              }
                                              errors++;
                                            } else {
                                              if (func2(data22) < 1) {
                                                const err98 = { instancePath: instancePath + "/profile/nickname", schemaPath: "#/anyOf/3/properties/profile/properties/nickname/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                                                if (vErrors === null) {
                                                  vErrors = [err98];
                                                } else {
                                                  vErrors.push(err98);
                                                }
                                                errors++;
                                              } else {
                                                if (!pattern2.test(data22)) {
                                                  const err99 = { instancePath: instancePath + "/profile/nickname", schemaPath: "#/anyOf/3/properties/profile/properties/nickname/pattern", keyword: "pattern", params: { pattern: "^[^\\s\\u0000-\\u001f\\u007f](?:[^\\u0000-\\u001f\\u007f]*[^\\s\\u0000-\\u001f\\u007f])?$" }, message: 'must match pattern "^[^\\s\\u0000-\\u001f\\u007f](?:[^\\u0000-\\u001f\\u007f]*[^\\s\\u0000-\\u001f\\u007f])?$"' };
                                                  if (vErrors === null) {
                                                    vErrors = [err99];
                                                  } else {
                                                    vErrors.push(err99);
                                                  }
                                                  errors++;
                                                }
                                              }
                                            }
                                          } else {
                                            const err100 = { instancePath: instancePath + "/profile/nickname", schemaPath: "#/anyOf/3/properties/profile/properties/nickname/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                            if (vErrors === null) {
                                              vErrors = [err100];
                                            } else {
                                              vErrors.push(err100);
                                            }
                                            errors++;
                                          }
                                        }
                                        var valid10 = _errs89 === errors;
                                      } else {
                                        var valid10 = true;
                                      }
                                      if (valid10) {
                                        if (data21.gradeBand !== void 0) {
                                          let data23 = data21.gradeBand;
                                          const _errs91 = errors;
                                          const _errs92 = errors;
                                          let valid11 = false;
                                          const _errs93 = errors;
                                          if (typeof data23 !== "string") {
                                            const err101 = { instancePath: instancePath + "/profile/gradeBand", schemaPath: "#/anyOf/3/properties/profile/properties/gradeBand/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                            if (vErrors === null) {
                                              vErrors = [err101];
                                            } else {
                                              vErrors.push(err101);
                                            }
                                            errors++;
                                          }
                                          if ("1-2" !== data23) {
                                            const err102 = { instancePath: instancePath + "/profile/gradeBand", schemaPath: "#/anyOf/3/properties/profile/properties/gradeBand/anyOf/0/const", keyword: "const", params: { allowedValue: "1-2" }, message: "must be equal to constant" };
                                            if (vErrors === null) {
                                              vErrors = [err102];
                                            } else {
                                              vErrors.push(err102);
                                            }
                                            errors++;
                                          }
                                          var _valid5 = _errs93 === errors;
                                          valid11 = valid11 || _valid5;
                                          if (!valid11) {
                                            const _errs95 = errors;
                                            if (typeof data23 !== "string") {
                                              const err103 = { instancePath: instancePath + "/profile/gradeBand", schemaPath: "#/anyOf/3/properties/profile/properties/gradeBand/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                              if (vErrors === null) {
                                                vErrors = [err103];
                                              } else {
                                                vErrors.push(err103);
                                              }
                                              errors++;
                                            }
                                            if ("3-4" !== data23) {
                                              const err104 = { instancePath: instancePath + "/profile/gradeBand", schemaPath: "#/anyOf/3/properties/profile/properties/gradeBand/anyOf/1/const", keyword: "const", params: { allowedValue: "3-4" }, message: "must be equal to constant" };
                                              if (vErrors === null) {
                                                vErrors = [err104];
                                              } else {
                                                vErrors.push(err104);
                                              }
                                              errors++;
                                            }
                                            var _valid5 = _errs95 === errors;
                                            valid11 = valid11 || _valid5;
                                            if (!valid11) {
                                              const _errs97 = errors;
                                              if (typeof data23 !== "string") {
                                                const err105 = { instancePath: instancePath + "/profile/gradeBand", schemaPath: "#/anyOf/3/properties/profile/properties/gradeBand/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                if (vErrors === null) {
                                                  vErrors = [err105];
                                                } else {
                                                  vErrors.push(err105);
                                                }
                                                errors++;
                                              }
                                              if ("5-6" !== data23) {
                                                const err106 = { instancePath: instancePath + "/profile/gradeBand", schemaPath: "#/anyOf/3/properties/profile/properties/gradeBand/anyOf/2/const", keyword: "const", params: { allowedValue: "5-6" }, message: "must be equal to constant" };
                                                if (vErrors === null) {
                                                  vErrors = [err106];
                                                } else {
                                                  vErrors.push(err106);
                                                }
                                                errors++;
                                              }
                                              var _valid5 = _errs97 === errors;
                                              valid11 = valid11 || _valid5;
                                            }
                                          }
                                          if (!valid11) {
                                            const err107 = { instancePath: instancePath + "/profile/gradeBand", schemaPath: "#/anyOf/3/properties/profile/properties/gradeBand/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                            if (vErrors === null) {
                                              vErrors = [err107];
                                            } else {
                                              vErrors.push(err107);
                                            }
                                            errors++;
                                          } else {
                                            errors = _errs92;
                                            if (vErrors !== null) {
                                              if (_errs92) {
                                                vErrors.length = _errs92;
                                              } else {
                                                vErrors = null;
                                              }
                                            }
                                          }
                                          var valid10 = _errs91 === errors;
                                        } else {
                                          var valid10 = true;
                                        }
                                        if (valid10) {
                                          if (data21.englishStart !== void 0) {
                                            let data24 = data21.englishStart;
                                            const _errs99 = errors;
                                            const _errs100 = errors;
                                            let valid12 = false;
                                            const _errs101 = errors;
                                            if (typeof data24 !== "string") {
                                              const err108 = { instancePath: instancePath + "/profile/englishStart", schemaPath: "#/anyOf/3/properties/profile/properties/englishStart/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                              if (vErrors === null) {
                                                vErrors = [err108];
                                              } else {
                                                vErrors.push(err108);
                                              }
                                              errors++;
                                            }
                                            if ("new" !== data24) {
                                              const err109 = { instancePath: instancePath + "/profile/englishStart", schemaPath: "#/anyOf/3/properties/profile/properties/englishStart/anyOf/0/const", keyword: "const", params: { allowedValue: "new" }, message: "must be equal to constant" };
                                              if (vErrors === null) {
                                                vErrors = [err109];
                                              } else {
                                                vErrors.push(err109);
                                              }
                                              errors++;
                                            }
                                            var _valid6 = _errs101 === errors;
                                            valid12 = valid12 || _valid6;
                                            if (!valid12) {
                                              const _errs103 = errors;
                                              if (typeof data24 !== "string") {
                                                const err110 = { instancePath: instancePath + "/profile/englishStart", schemaPath: "#/anyOf/3/properties/profile/properties/englishStart/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                if (vErrors === null) {
                                                  vErrors = [err110];
                                                } else {
                                                  vErrors.push(err110);
                                                }
                                                errors++;
                                              }
                                              if ("words" !== data24) {
                                                const err111 = { instancePath: instancePath + "/profile/englishStart", schemaPath: "#/anyOf/3/properties/profile/properties/englishStart/anyOf/1/const", keyword: "const", params: { allowedValue: "words" }, message: "must be equal to constant" };
                                                if (vErrors === null) {
                                                  vErrors = [err111];
                                                } else {
                                                  vErrors.push(err111);
                                                }
                                                errors++;
                                              }
                                              var _valid6 = _errs103 === errors;
                                              valid12 = valid12 || _valid6;
                                              if (!valid12) {
                                                const _errs105 = errors;
                                                if (typeof data24 !== "string") {
                                                  const err112 = { instancePath: instancePath + "/profile/englishStart", schemaPath: "#/anyOf/3/properties/profile/properties/englishStart/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                  if (vErrors === null) {
                                                    vErrors = [err112];
                                                  } else {
                                                    vErrors.push(err112);
                                                  }
                                                  errors++;
                                                }
                                                if ("sentences" !== data24) {
                                                  const err113 = { instancePath: instancePath + "/profile/englishStart", schemaPath: "#/anyOf/3/properties/profile/properties/englishStart/anyOf/2/const", keyword: "const", params: { allowedValue: "sentences" }, message: "must be equal to constant" };
                                                  if (vErrors === null) {
                                                    vErrors = [err113];
                                                  } else {
                                                    vErrors.push(err113);
                                                  }
                                                  errors++;
                                                }
                                                var _valid6 = _errs105 === errors;
                                                valid12 = valid12 || _valid6;
                                              }
                                            }
                                            if (!valid12) {
                                              const err114 = { instancePath: instancePath + "/profile/englishStart", schemaPath: "#/anyOf/3/properties/profile/properties/englishStart/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                              if (vErrors === null) {
                                                vErrors = [err114];
                                              } else {
                                                vErrors.push(err114);
                                              }
                                              errors++;
                                            } else {
                                              errors = _errs100;
                                              if (vErrors !== null) {
                                                if (_errs100) {
                                                  vErrors.length = _errs100;
                                                } else {
                                                  vErrors = null;
                                                }
                                              }
                                            }
                                            var valid10 = _errs99 === errors;
                                          } else {
                                            var valid10 = true;
                                          }
                                          if (valid10) {
                                            if (data21.avatarId !== void 0) {
                                              let data25 = data21.avatarId;
                                              const _errs107 = errors;
                                              const _errs108 = errors;
                                              let valid13 = false;
                                              const _errs109 = errors;
                                              if (typeof data25 !== "string") {
                                                const err115 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/3/properties/profile/properties/avatarId/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                if (vErrors === null) {
                                                  vErrors = [err115];
                                                } else {
                                                  vErrors.push(err115);
                                                }
                                                errors++;
                                              }
                                              if ("cat" !== data25) {
                                                const err116 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/3/properties/profile/properties/avatarId/anyOf/0/const", keyword: "const", params: { allowedValue: "cat" }, message: "must be equal to constant" };
                                                if (vErrors === null) {
                                                  vErrors = [err116];
                                                } else {
                                                  vErrors.push(err116);
                                                }
                                                errors++;
                                              }
                                              var _valid7 = _errs109 === errors;
                                              valid13 = valid13 || _valid7;
                                              if (!valid13) {
                                                const _errs111 = errors;
                                                if (typeof data25 !== "string") {
                                                  const err117 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/3/properties/profile/properties/avatarId/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                  if (vErrors === null) {
                                                    vErrors = [err117];
                                                  } else {
                                                    vErrors.push(err117);
                                                  }
                                                  errors++;
                                                }
                                                if ("dog" !== data25) {
                                                  const err118 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/3/properties/profile/properties/avatarId/anyOf/1/const", keyword: "const", params: { allowedValue: "dog" }, message: "must be equal to constant" };
                                                  if (vErrors === null) {
                                                    vErrors = [err118];
                                                  } else {
                                                    vErrors.push(err118);
                                                  }
                                                  errors++;
                                                }
                                                var _valid7 = _errs111 === errors;
                                                valid13 = valid13 || _valid7;
                                                if (!valid13) {
                                                  const _errs113 = errors;
                                                  if (typeof data25 !== "string") {
                                                    const err119 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/3/properties/profile/properties/avatarId/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                    if (vErrors === null) {
                                                      vErrors = [err119];
                                                    } else {
                                                      vErrors.push(err119);
                                                    }
                                                    errors++;
                                                  }
                                                  if ("rabbit" !== data25) {
                                                    const err120 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/3/properties/profile/properties/avatarId/anyOf/2/const", keyword: "const", params: { allowedValue: "rabbit" }, message: "must be equal to constant" };
                                                    if (vErrors === null) {
                                                      vErrors = [err120];
                                                    } else {
                                                      vErrors.push(err120);
                                                    }
                                                    errors++;
                                                  }
                                                  var _valid7 = _errs113 === errors;
                                                  valid13 = valid13 || _valid7;
                                                  if (!valid13) {
                                                    const _errs115 = errors;
                                                    if (typeof data25 !== "string") {
                                                      const err121 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/3/properties/profile/properties/avatarId/anyOf/3/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                      if (vErrors === null) {
                                                        vErrors = [err121];
                                                      } else {
                                                        vErrors.push(err121);
                                                      }
                                                      errors++;
                                                    }
                                                    if ("bear" !== data25) {
                                                      const err122 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/3/properties/profile/properties/avatarId/anyOf/3/const", keyword: "const", params: { allowedValue: "bear" }, message: "must be equal to constant" };
                                                      if (vErrors === null) {
                                                        vErrors = [err122];
                                                      } else {
                                                        vErrors.push(err122);
                                                      }
                                                      errors++;
                                                    }
                                                    var _valid7 = _errs115 === errors;
                                                    valid13 = valid13 || _valid7;
                                                    if (!valid13) {
                                                      const _errs117 = errors;
                                                      if (typeof data25 !== "string") {
                                                        const err123 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/3/properties/profile/properties/avatarId/anyOf/4/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                        if (vErrors === null) {
                                                          vErrors = [err123];
                                                        } else {
                                                          vErrors.push(err123);
                                                        }
                                                        errors++;
                                                      }
                                                      if ("fox" !== data25) {
                                                        const err124 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/3/properties/profile/properties/avatarId/anyOf/4/const", keyword: "const", params: { allowedValue: "fox" }, message: "must be equal to constant" };
                                                        if (vErrors === null) {
                                                          vErrors = [err124];
                                                        } else {
                                                          vErrors.push(err124);
                                                        }
                                                        errors++;
                                                      }
                                                      var _valid7 = _errs117 === errors;
                                                      valid13 = valid13 || _valid7;
                                                      if (!valid13) {
                                                        const _errs119 = errors;
                                                        if (typeof data25 !== "string") {
                                                          const err125 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/3/properties/profile/properties/avatarId/anyOf/5/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                          if (vErrors === null) {
                                                            vErrors = [err125];
                                                          } else {
                                                            vErrors.push(err125);
                                                          }
                                                          errors++;
                                                        }
                                                        if ("owl" !== data25) {
                                                          const err126 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/3/properties/profile/properties/avatarId/anyOf/5/const", keyword: "const", params: { allowedValue: "owl" }, message: "must be equal to constant" };
                                                          if (vErrors === null) {
                                                            vErrors = [err126];
                                                          } else {
                                                            vErrors.push(err126);
                                                          }
                                                          errors++;
                                                        }
                                                        var _valid7 = _errs119 === errors;
                                                        valid13 = valid13 || _valid7;
                                                      }
                                                    }
                                                  }
                                                }
                                              }
                                              if (!valid13) {
                                                const err127 = { instancePath: instancePath + "/profile/avatarId", schemaPath: "#/anyOf/3/properties/profile/properties/avatarId/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                                if (vErrors === null) {
                                                  vErrors = [err127];
                                                } else {
                                                  vErrors.push(err127);
                                                }
                                                errors++;
                                              } else {
                                                errors = _errs108;
                                                if (vErrors !== null) {
                                                  if (_errs108) {
                                                    vErrors.length = _errs108;
                                                  } else {
                                                    vErrors = null;
                                                  }
                                                }
                                              }
                                              var valid10 = _errs107 === errors;
                                            } else {
                                              var valid10 = true;
                                            }
                                          }
                                        }
                                      }
                                    }
                                  }
                                } else {
                                  const err128 = { instancePath: instancePath + "/profile", schemaPath: "#/anyOf/3/properties/profile/type", keyword: "type", params: { type: "object" }, message: "must be object" };
                                  if (vErrors === null) {
                                    vErrors = [err128];
                                  } else {
                                    vErrors.push(err128);
                                  }
                                  errors++;
                                }
                              }
                              var valid9 = _errs86 === errors;
                            } else {
                              var valid9 = true;
                            }
                          }
                        }
                      }
                    }
                  }
                }
              } else {
                const err129 = { instancePath, schemaPath: "#/anyOf/3/type", keyword: "type", params: { type: "object" }, message: "must be object" };
                if (vErrors === null) {
                  vErrors = [err129];
                } else {
                  vErrors.push(err129);
                }
                errors++;
              }
            }
            var _valid0 = _errs75 === errors;
            valid0 = valid0 || _valid0;
            if (!valid0) {
              const _errs121 = errors;
              if (errors === _errs121) {
                if (data && typeof data == "object" && !Array.isArray(data)) {
                  let missing6;
                  if (data.operationId === void 0 && (missing6 = "operationId") || data.expectedRevision === void 0 && (missing6 = "expectedRevision") || data.action === void 0 && (missing6 = "action") || data.childId === void 0 && (missing6 = "childId")) {
                    const err130 = { instancePath, schemaPath: "#/anyOf/4/required", keyword: "required", params: { missingProperty: missing6 }, message: "must have required property '" + missing6 + "'" };
                    if (vErrors === null) {
                      vErrors = [err130];
                    } else {
                      vErrors.push(err130);
                    }
                    errors++;
                  } else {
                    const _errs123 = errors;
                    for (const key6 in data) {
                      if (!(key6 === "operationId" || key6 === "expectedRevision" || key6 === "action" || key6 === "childId")) {
                        const err131 = { instancePath, schemaPath: "#/anyOf/4/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key6 }, message: "must NOT have additional properties" };
                        if (vErrors === null) {
                          vErrors = [err131];
                        } else {
                          vErrors.push(err131);
                        }
                        errors++;
                        break;
                      }
                    }
                    if (_errs123 === errors) {
                      if (data.operationId !== void 0) {
                        let data26 = data.operationId;
                        const _errs124 = errors;
                        if (errors === _errs124) {
                          if (errors === _errs124) {
                            if (typeof data26 === "string") {
                              if (func2(data26) > 36) {
                                const err132 = { instancePath: instancePath + "/operationId", schemaPath: "#/anyOf/4/properties/operationId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" };
                                if (vErrors === null) {
                                  vErrors = [err132];
                                } else {
                                  vErrors.push(err132);
                                }
                                errors++;
                              } else {
                                if (func2(data26) < 36) {
                                  const err133 = { instancePath: instancePath + "/operationId", schemaPath: "#/anyOf/4/properties/operationId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" };
                                  if (vErrors === null) {
                                    vErrors = [err133];
                                  } else {
                                    vErrors.push(err133);
                                  }
                                  errors++;
                                } else {
                                  if (!formats0.test(data26)) {
                                    const err134 = { instancePath: instancePath + "/operationId", schemaPath: "#/anyOf/4/properties/operationId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
                                    if (vErrors === null) {
                                      vErrors = [err134];
                                    } else {
                                      vErrors.push(err134);
                                    }
                                    errors++;
                                  }
                                }
                              }
                            } else {
                              const err135 = { instancePath: instancePath + "/operationId", schemaPath: "#/anyOf/4/properties/operationId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                              if (vErrors === null) {
                                vErrors = [err135];
                              } else {
                                vErrors.push(err135);
                              }
                              errors++;
                            }
                          }
                        }
                        var valid14 = _errs124 === errors;
                      } else {
                        var valid14 = true;
                      }
                      if (valid14) {
                        if (data.expectedRevision !== void 0) {
                          let data27 = data.expectedRevision;
                          const _errs126 = errors;
                          if (!(typeof data27 == "number" && (!(data27 % 1) && !isNaN(data27)) && isFinite(data27))) {
                            const err136 = { instancePath: instancePath + "/expectedRevision", schemaPath: "#/anyOf/4/properties/expectedRevision/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
                            if (vErrors === null) {
                              vErrors = [err136];
                            } else {
                              vErrors.push(err136);
                            }
                            errors++;
                          }
                          if (errors === _errs126) {
                            if (typeof data27 == "number" && isFinite(data27)) {
                              if (data27 > 9007199254740991 || isNaN(data27)) {
                                const err137 = { instancePath: instancePath + "/expectedRevision", schemaPath: "#/anyOf/4/properties/expectedRevision/maximum", keyword: "maximum", params: { comparison: "<=", limit: 9007199254740991 }, message: "must be <= 9007199254740991" };
                                if (vErrors === null) {
                                  vErrors = [err137];
                                } else {
                                  vErrors.push(err137);
                                }
                                errors++;
                              } else {
                                if (data27 < 1 || isNaN(data27)) {
                                  const err138 = { instancePath: instancePath + "/expectedRevision", schemaPath: "#/anyOf/4/properties/expectedRevision/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" };
                                  if (vErrors === null) {
                                    vErrors = [err138];
                                  } else {
                                    vErrors.push(err138);
                                  }
                                  errors++;
                                }
                              }
                            }
                          }
                          var valid14 = _errs126 === errors;
                        } else {
                          var valid14 = true;
                        }
                        if (valid14) {
                          if (data.action !== void 0) {
                            let data28 = data.action;
                            const _errs128 = errors;
                            if (typeof data28 !== "string") {
                              const err139 = { instancePath: instancePath + "/action", schemaPath: "#/anyOf/4/properties/action/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                              if (vErrors === null) {
                                vErrors = [err139];
                              } else {
                                vErrors.push(err139);
                              }
                              errors++;
                            }
                            if ("deleteChild" !== data28) {
                              const err140 = { instancePath: instancePath + "/action", schemaPath: "#/anyOf/4/properties/action/const", keyword: "const", params: { allowedValue: "deleteChild" }, message: "must be equal to constant" };
                              if (vErrors === null) {
                                vErrors = [err140];
                              } else {
                                vErrors.push(err140);
                              }
                              errors++;
                            }
                            var valid14 = _errs128 === errors;
                          } else {
                            var valid14 = true;
                          }
                          if (valid14) {
                            if (data.childId !== void 0) {
                              let data29 = data.childId;
                              const _errs130 = errors;
                              if (errors === _errs130) {
                                if (errors === _errs130) {
                                  if (typeof data29 === "string") {
                                    if (func2(data29) > 36) {
                                      const err141 = { instancePath: instancePath + "/childId", schemaPath: "#/anyOf/4/properties/childId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" };
                                      if (vErrors === null) {
                                        vErrors = [err141];
                                      } else {
                                        vErrors.push(err141);
                                      }
                                      errors++;
                                    } else {
                                      if (func2(data29) < 36) {
                                        const err142 = { instancePath: instancePath + "/childId", schemaPath: "#/anyOf/4/properties/childId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" };
                                        if (vErrors === null) {
                                          vErrors = [err142];
                                        } else {
                                          vErrors.push(err142);
                                        }
                                        errors++;
                                      } else {
                                        if (!formats0.test(data29)) {
                                          const err143 = { instancePath: instancePath + "/childId", schemaPath: "#/anyOf/4/properties/childId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
                                          if (vErrors === null) {
                                            vErrors = [err143];
                                          } else {
                                            vErrors.push(err143);
                                          }
                                          errors++;
                                        }
                                      }
                                    }
                                  } else {
                                    const err144 = { instancePath: instancePath + "/childId", schemaPath: "#/anyOf/4/properties/childId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                    if (vErrors === null) {
                                      vErrors = [err144];
                                    } else {
                                      vErrors.push(err144);
                                    }
                                    errors++;
                                  }
                                }
                              }
                              var valid14 = _errs130 === errors;
                            } else {
                              var valid14 = true;
                            }
                          }
                        }
                      }
                    }
                  }
                } else {
                  const err145 = { instancePath, schemaPath: "#/anyOf/4/type", keyword: "type", params: { type: "object" }, message: "must be object" };
                  if (vErrors === null) {
                    vErrors = [err145];
                  } else {
                    vErrors.push(err145);
                  }
                  errors++;
                }
              }
              var _valid0 = _errs121 === errors;
              valid0 = valid0 || _valid0;
            }
          }
        }
      }
      if (!valid0) {
        const err146 = { instancePath, schemaPath: "#/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err146];
        } else {
          vErrors.push(err146);
        }
        errors++;
        validate14.errors = vErrors;
        return false;
      } else {
        errors = _errs0;
        if (vErrors !== null) {
          if (_errs0) {
            vErrors.length = _errs0;
          } else {
            vErrors = null;
          }
        }
      }
      validate14.errors = vErrors;
      return errors === 0;
    }
    exports.FamilyAccessQuery = validate15;
    function validate15(data, { instancePath = "", parentData, parentDataProperty, rootData = data } = {}) {
      let vErrors = null;
      let errors = 0;
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          let missing0;
          if (data.childId === void 0 && (missing0 = "childId") || data.kind === void 0 && (missing0 = "kind")) {
            validate15.errors = [{ instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: missing0 }, message: "must have required property '" + missing0 + "'" }];
            return false;
          } else {
            const _errs1 = errors;
            for (const key0 in data) {
              if (!(key0 === "childId" || key0 === "kind")) {
                validate15.errors = [{ instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" }];
                return false;
                break;
              }
            }
            if (_errs1 === errors) {
              if (data.childId !== void 0) {
                let data0 = data.childId;
                const _errs2 = errors;
                if (errors === _errs2) {
                  if (errors === _errs2) {
                    if (typeof data0 === "string") {
                      if (func2(data0) > 36) {
                        validate15.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                        return false;
                      } else {
                        if (func2(data0) < 36) {
                          validate15.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                          return false;
                        } else {
                          if (!formats0.test(data0)) {
                            validate15.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                            return false;
                          }
                        }
                      }
                    } else {
                      validate15.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                      return false;
                    }
                  }
                }
                var valid0 = _errs2 === errors;
              } else {
                var valid0 = true;
              }
              if (valid0) {
                if (data.kind !== void 0) {
                  let data1 = data.kind;
                  const _errs4 = errors;
                  const _errs5 = errors;
                  let valid1 = false;
                  const _errs6 = errors;
                  if (typeof data1 !== "string") {
                    const err0 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err0];
                    } else {
                      vErrors.push(err0);
                    }
                    errors++;
                  }
                  if ("learningRecords" !== data1) {
                    const err1 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/0/const", keyword: "const", params: { allowedValue: "learningRecords" }, message: "must be equal to constant" };
                    if (vErrors === null) {
                      vErrors = [err1];
                    } else {
                      vErrors.push(err1);
                    }
                    errors++;
                  }
                  var _valid0 = _errs6 === errors;
                  valid1 = valid1 || _valid0;
                  if (!valid1) {
                    const _errs8 = errors;
                    if (typeof data1 !== "string") {
                      const err2 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                      if (vErrors === null) {
                        vErrors = [err2];
                      } else {
                        vErrors.push(err2);
                      }
                      errors++;
                    }
                    if ("adultVoice" !== data1) {
                      const err3 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/1/const", keyword: "const", params: { allowedValue: "adultVoice" }, message: "must be equal to constant" };
                      if (vErrors === null) {
                        vErrors = [err3];
                      } else {
                        vErrors.push(err3);
                      }
                      errors++;
                    }
                    var _valid0 = _errs8 === errors;
                    valid1 = valid1 || _valid0;
                    if (!valid1) {
                      const _errs10 = errors;
                      if (typeof data1 !== "string") {
                        const err4 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                        if (vErrors === null) {
                          vErrors = [err4];
                        } else {
                          vErrors.push(err4);
                        }
                        errors++;
                      }
                      if ("artworkSharing" !== data1) {
                        const err5 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/2/const", keyword: "const", params: { allowedValue: "artworkSharing" }, message: "must be equal to constant" };
                        if (vErrors === null) {
                          vErrors = [err5];
                        } else {
                          vErrors.push(err5);
                        }
                        errors++;
                      }
                      var _valid0 = _errs10 === errors;
                      valid1 = valid1 || _valid0;
                    }
                  }
                  if (!valid1) {
                    const err6 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                    if (vErrors === null) {
                      vErrors = [err6];
                    } else {
                      vErrors.push(err6);
                    }
                    errors++;
                    validate15.errors = vErrors;
                    return false;
                  } else {
                    errors = _errs5;
                    if (vErrors !== null) {
                      if (_errs5) {
                        vErrors.length = _errs5;
                      } else {
                        vErrors = null;
                      }
                    }
                  }
                  var valid0 = _errs4 === errors;
                } else {
                  var valid0 = true;
                }
              }
            }
          }
        } else {
          validate15.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate15.errors = vErrors;
      return errors === 0;
    }
  }
});
export default require_validators();
