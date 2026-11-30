// 此文件由pnpm --filter @telltale/contracts generate生成。
var __getOwnPropNames = Object.getOwnPropertyNames;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};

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

// validators.cjs
var require_validators = __commonJS({
  "validators.cjs"(exports) {
    exports.LearningRecordAttempt = validate10;
    var formats0 = /^(?:urn:uuid:)?[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
    var formats4 = require_formats().fullFormats["date-time"];
    var func2 = require_ucs2length().default;
    var pattern0 = new RegExp("Z$", "u");
    function validate10(data, { instancePath = "", parentData, parentDataProperty, rootData = data } = {}) {
      let vErrors = null;
      let errors = 0;
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          let missing0;
          if (data.exerciseId === void 0 && (missing0 = "exerciseId") || data.targetId === void 0 && (missing0 = "targetId") || data.result === void 0 && (missing0 = "result") || data.evidence === void 0 && (missing0 = "evidence") || data.createdAt === void 0 && (missing0 = "createdAt") || data.support === void 0 && (missing0 = "support")) {
            validate10.errors = [{ instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: missing0 }, message: "must have required property '" + missing0 + "'" }];
            return false;
          } else {
            const _errs1 = errors;
            for (const key0 in data) {
              if (!(key0 === "exerciseId" || key0 === "targetId" || key0 === "result" || key0 === "evidence" || key0 === "createdAt" || key0 === "support")) {
                validate10.errors = [{ instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" }];
                return false;
                break;
              }
            }
            if (_errs1 === errors) {
              if (data.exerciseId !== void 0) {
                let data0 = data.exerciseId;
                const _errs2 = errors;
                if (errors === _errs2) {
                  if (errors === _errs2) {
                    if (typeof data0 === "string") {
                      if (func2(data0) > 36) {
                        validate10.errors = [{ instancePath: instancePath + "/exerciseId", schemaPath: "#/properties/exerciseId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                        return false;
                      } else {
                        if (func2(data0) < 36) {
                          validate10.errors = [{ instancePath: instancePath + "/exerciseId", schemaPath: "#/properties/exerciseId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                          return false;
                        } else {
                          if (!formats0.test(data0)) {
                            validate10.errors = [{ instancePath: instancePath + "/exerciseId", schemaPath: "#/properties/exerciseId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                            return false;
                          }
                        }
                      }
                    } else {
                      validate10.errors = [{ instancePath: instancePath + "/exerciseId", schemaPath: "#/properties/exerciseId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                      return false;
                    }
                  }
                }
                var valid0 = _errs2 === errors;
              } else {
                var valid0 = true;
              }
              if (valid0) {
                if (data.targetId !== void 0) {
                  let data1 = data.targetId;
                  const _errs4 = errors;
                  if (errors === _errs4) {
                    if (errors === _errs4) {
                      if (typeof data1 === "string") {
                        if (func2(data1) > 36) {
                          validate10.errors = [{ instancePath: instancePath + "/targetId", schemaPath: "#/properties/targetId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                          return false;
                        } else {
                          if (func2(data1) < 36) {
                            validate10.errors = [{ instancePath: instancePath + "/targetId", schemaPath: "#/properties/targetId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                            return false;
                          } else {
                            if (!formats0.test(data1)) {
                              validate10.errors = [{ instancePath: instancePath + "/targetId", schemaPath: "#/properties/targetId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                              return false;
                            }
                          }
                        }
                      } else {
                        validate10.errors = [{ instancePath: instancePath + "/targetId", schemaPath: "#/properties/targetId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                        return false;
                      }
                    }
                  }
                  var valid0 = _errs4 === errors;
                } else {
                  var valid0 = true;
                }
                if (valid0) {
                  if (data.result !== void 0) {
                    let data2 = data.result;
                    const _errs6 = errors;
                    const _errs7 = errors;
                    let valid1 = false;
                    const _errs8 = errors;
                    if (typeof data2 !== "string") {
                      const err0 = { instancePath: instancePath + "/result", schemaPath: "#/properties/result/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                      if (vErrors === null) {
                        vErrors = [err0];
                      } else {
                        vErrors.push(err0);
                      }
                      errors++;
                    }
                    if ("correct" !== data2) {
                      const err1 = { instancePath: instancePath + "/result", schemaPath: "#/properties/result/anyOf/0/const", keyword: "const", params: { allowedValue: "correct" }, message: "must be equal to constant" };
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
                        const err2 = { instancePath: instancePath + "/result", schemaPath: "#/properties/result/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                        if (vErrors === null) {
                          vErrors = [err2];
                        } else {
                          vErrors.push(err2);
                        }
                        errors++;
                      }
                      if ("incorrect" !== data2) {
                        const err3 = { instancePath: instancePath + "/result", schemaPath: "#/properties/result/anyOf/1/const", keyword: "const", params: { allowedValue: "incorrect" }, message: "must be equal to constant" };
                        if (vErrors === null) {
                          vErrors = [err3];
                        } else {
                          vErrors.push(err3);
                        }
                        errors++;
                      }
                      var _valid0 = _errs10 === errors;
                      valid1 = valid1 || _valid0;
                      if (!valid1) {
                        const _errs12 = errors;
                        if (typeof data2 !== "string") {
                          const err4 = { instancePath: instancePath + "/result", schemaPath: "#/properties/result/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                          if (vErrors === null) {
                            vErrors = [err4];
                          } else {
                            vErrors.push(err4);
                          }
                          errors++;
                        }
                        if ("skipped" !== data2) {
                          const err5 = { instancePath: instancePath + "/result", schemaPath: "#/properties/result/anyOf/2/const", keyword: "const", params: { allowedValue: "skipped" }, message: "must be equal to constant" };
                          if (vErrors === null) {
                            vErrors = [err5];
                          } else {
                            vErrors.push(err5);
                          }
                          errors++;
                        }
                        var _valid0 = _errs12 === errors;
                        valid1 = valid1 || _valid0;
                      }
                    }
                    if (!valid1) {
                      const err6 = { instancePath: instancePath + "/result", schemaPath: "#/properties/result/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                      if (vErrors === null) {
                        vErrors = [err6];
                      } else {
                        vErrors.push(err6);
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
                  if (valid0) {
                    if (data.evidence !== void 0) {
                      let data3 = data.evidence;
                      const _errs14 = errors;
                      const _errs15 = errors;
                      let valid2 = false;
                      const _errs16 = errors;
                      if (typeof data3 !== "string") {
                        const err7 = { instancePath: instancePath + "/evidence", schemaPath: "#/properties/evidence/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                        if (vErrors === null) {
                          vErrors = [err7];
                        } else {
                          vErrors.push(err7);
                        }
                        errors++;
                      }
                      if ("independent" !== data3) {
                        const err8 = { instancePath: instancePath + "/evidence", schemaPath: "#/properties/evidence/anyOf/0/const", keyword: "const", params: { allowedValue: "independent" }, message: "must be equal to constant" };
                        if (vErrors === null) {
                          vErrors = [err8];
                        } else {
                          vErrors.push(err8);
                        }
                        errors++;
                      }
                      var _valid1 = _errs16 === errors;
                      valid2 = valid2 || _valid1;
                      if (!valid2) {
                        const _errs18 = errors;
                        if (typeof data3 !== "string") {
                          const err9 = { instancePath: instancePath + "/evidence", schemaPath: "#/properties/evidence/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                          if (vErrors === null) {
                            vErrors = [err9];
                          } else {
                            vErrors.push(err9);
                          }
                          errors++;
                        }
                        if ("supported" !== data3) {
                          const err10 = { instancePath: instancePath + "/evidence", schemaPath: "#/properties/evidence/anyOf/1/const", keyword: "const", params: { allowedValue: "supported" }, message: "must be equal to constant" };
                          if (vErrors === null) {
                            vErrors = [err10];
                          } else {
                            vErrors.push(err10);
                          }
                          errors++;
                        }
                        var _valid1 = _errs18 === errors;
                        valid2 = valid2 || _valid1;
                        if (!valid2) {
                          const _errs20 = errors;
                          if (typeof data3 !== "string") {
                            const err11 = { instancePath: instancePath + "/evidence", schemaPath: "#/properties/evidence/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                            if (vErrors === null) {
                              vErrors = [err11];
                            } else {
                              vErrors.push(err11);
                            }
                            errors++;
                          }
                          if ("retry" !== data3) {
                            const err12 = { instancePath: instancePath + "/evidence", schemaPath: "#/properties/evidence/anyOf/2/const", keyword: "const", params: { allowedValue: "retry" }, message: "must be equal to constant" };
                            if (vErrors === null) {
                              vErrors = [err12];
                            } else {
                              vErrors.push(err12);
                            }
                            errors++;
                          }
                          var _valid1 = _errs20 === errors;
                          valid2 = valid2 || _valid1;
                          if (!valid2) {
                            const _errs22 = errors;
                            if (typeof data3 !== "string") {
                              const err13 = { instancePath: instancePath + "/evidence", schemaPath: "#/properties/evidence/anyOf/3/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                              if (vErrors === null) {
                                vErrors = [err13];
                              } else {
                                vErrors.push(err13);
                              }
                              errors++;
                            }
                            if ("skipped" !== data3) {
                              const err14 = { instancePath: instancePath + "/evidence", schemaPath: "#/properties/evidence/anyOf/3/const", keyword: "const", params: { allowedValue: "skipped" }, message: "must be equal to constant" };
                              if (vErrors === null) {
                                vErrors = [err14];
                              } else {
                                vErrors.push(err14);
                              }
                              errors++;
                            }
                            var _valid1 = _errs22 === errors;
                            valid2 = valid2 || _valid1;
                          }
                        }
                      }
                      if (!valid2) {
                        const err15 = { instancePath: instancePath + "/evidence", schemaPath: "#/properties/evidence/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                        if (vErrors === null) {
                          vErrors = [err15];
                        } else {
                          vErrors.push(err15);
                        }
                        errors++;
                        validate10.errors = vErrors;
                        return false;
                      } else {
                        errors = _errs15;
                        if (vErrors !== null) {
                          if (_errs15) {
                            vErrors.length = _errs15;
                          } else {
                            vErrors = null;
                          }
                        }
                      }
                      var valid0 = _errs14 === errors;
                    } else {
                      var valid0 = true;
                    }
                    if (valid0) {
                      if (data.createdAt !== void 0) {
                        let data4 = data.createdAt;
                        const _errs24 = errors;
                        if (errors === _errs24) {
                          if (errors === _errs24) {
                            if (typeof data4 === "string") {
                              if (func2(data4) > 30) {
                                validate10.errors = [{ instancePath: instancePath + "/createdAt", schemaPath: "#/properties/createdAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                return false;
                              } else {
                                if (!pattern0.test(data4)) {
                                  validate10.errors = [{ instancePath: instancePath + "/createdAt", schemaPath: "#/properties/createdAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                  return false;
                                } else {
                                  if (!formats4.validate(data4)) {
                                    validate10.errors = [{ instancePath: instancePath + "/createdAt", schemaPath: "#/properties/createdAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                    return false;
                                  }
                                }
                              }
                            } else {
                              validate10.errors = [{ instancePath: instancePath + "/createdAt", schemaPath: "#/properties/createdAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                              return false;
                            }
                          }
                        }
                        var valid0 = _errs24 === errors;
                      } else {
                        var valid0 = true;
                      }
                      if (valid0) {
                        if (data.support !== void 0) {
                          let data5 = data.support;
                          const _errs26 = errors;
                          if (errors === _errs26) {
                            if (Array.isArray(data5)) {
                              var valid3 = true;
                              const len0 = data5.length;
                              for (let i0 = 0; i0 < len0; i0++) {
                                let data6 = data5[i0];
                                const _errs28 = errors;
                                const _errs29 = errors;
                                let valid4 = false;
                                const _errs30 = errors;
                                if (typeof data6 !== "string") {
                                  const err16 = { instancePath: instancePath + "/support/" + i0, schemaPath: "#/properties/support/items/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                  if (vErrors === null) {
                                    vErrors = [err16];
                                  } else {
                                    vErrors.push(err16);
                                  }
                                  errors++;
                                }
                                if ("hint" !== data6) {
                                  const err17 = { instancePath: instancePath + "/support/" + i0, schemaPath: "#/properties/support/items/anyOf/0/const", keyword: "const", params: { allowedValue: "hint" }, message: "must be equal to constant" };
                                  if (vErrors === null) {
                                    vErrors = [err17];
                                  } else {
                                    vErrors.push(err17);
                                  }
                                  errors++;
                                }
                                var _valid2 = _errs30 === errors;
                                valid4 = valid4 || _valid2;
                                if (!valid4) {
                                  const _errs32 = errors;
                                  if (typeof data6 !== "string") {
                                    const err18 = { instancePath: instancePath + "/support/" + i0, schemaPath: "#/properties/support/items/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                    if (vErrors === null) {
                                      vErrors = [err18];
                                    } else {
                                      vErrors.push(err18);
                                    }
                                    errors++;
                                  }
                                  if ("adultHelp" !== data6) {
                                    const err19 = { instancePath: instancePath + "/support/" + i0, schemaPath: "#/properties/support/items/anyOf/1/const", keyword: "const", params: { allowedValue: "adultHelp" }, message: "must be equal to constant" };
                                    if (vErrors === null) {
                                      vErrors = [err19];
                                    } else {
                                      vErrors.push(err19);
                                    }
                                    errors++;
                                  }
                                  var _valid2 = _errs32 === errors;
                                  valid4 = valid4 || _valid2;
                                  if (!valid4) {
                                    const _errs34 = errors;
                                    if (typeof data6 !== "string") {
                                      const err20 = { instancePath: instancePath + "/support/" + i0, schemaPath: "#/properties/support/items/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                      if (vErrors === null) {
                                        vErrors = [err20];
                                      } else {
                                        vErrors.push(err20);
                                      }
                                      errors++;
                                    }
                                    if ("replay" !== data6) {
                                      const err21 = { instancePath: instancePath + "/support/" + i0, schemaPath: "#/properties/support/items/anyOf/2/const", keyword: "const", params: { allowedValue: "replay" }, message: "must be equal to constant" };
                                      if (vErrors === null) {
                                        vErrors = [err21];
                                      } else {
                                        vErrors.push(err21);
                                      }
                                      errors++;
                                    }
                                    var _valid2 = _errs34 === errors;
                                    valid4 = valid4 || _valid2;
                                  }
                                }
                                if (!valid4) {
                                  const err22 = { instancePath: instancePath + "/support/" + i0, schemaPath: "#/properties/support/items/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                  if (vErrors === null) {
                                    vErrors = [err22];
                                  } else {
                                    vErrors.push(err22);
                                  }
                                  errors++;
                                  validate10.errors = vErrors;
                                  return false;
                                } else {
                                  errors = _errs29;
                                  if (vErrors !== null) {
                                    if (_errs29) {
                                      vErrors.length = _errs29;
                                    } else {
                                      vErrors = null;
                                    }
                                  }
                                }
                                var valid3 = _errs28 === errors;
                                if (!valid3) {
                                  break;
                                }
                              }
                            } else {
                              validate10.errors = [{ instancePath: instancePath + "/support", schemaPath: "#/properties/support/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                              return false;
                            }
                          }
                          var valid0 = _errs26 === errors;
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
        } else {
          validate10.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate10.errors = vErrors;
      return errors === 0;
    }
    exports.WordEvidence = validate11;
    var schema12 = { "type": "object", "required": ["wordKey", "word", "status", "firstSeenAt", "lastSeenAt", "independentCount", "supportedCount"], "properties": { "previousEvidenceId": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "questions": { "type": "array", "items": { "type": "object", "required": ["attemptIndex", "type", "prompt"], "properties": { "attemptIndex": { "type": "integer", "minimum": 0, "maximum": 499 }, "type": { "anyOf": [{ "type": "string", "const": "choice" }, { "type": "string", "const": "match" }, { "type": "string", "const": "cloze" }] }, "prompt": { "type": "string", "minLength": 1, "maxLength": 1e3 } }, "additionalProperties": false }, "maxItems": 500 }, "wordKey": { "type": "string", "minLength": 1, "maxLength": 400 }, "word": { "type": "string", "minLength": 1, "maxLength": 80 }, "status": { "anyOf": [{ "type": "string", "const": "unpracticed" }, { "type": "string", "const": "needs_retry" }, { "type": "string", "const": "skipped" }, { "type": "string", "const": "independent" }, { "type": "string", "const": "supported" }, { "type": "string", "const": "retry" }] }, "firstSeenAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, "lastSeenAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, "independentCount": { "type": "integer", "minimum": 0 }, "supportedCount": { "type": "integer", "minimum": 0 } }, "additionalProperties": false };
    var func7 = Object.prototype.hasOwnProperty;
    function validate11(data, { instancePath = "", parentData, parentDataProperty, rootData = data } = {}) {
      let vErrors = null;
      let errors = 0;
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          let missing0;
          if (data.wordKey === void 0 && (missing0 = "wordKey") || data.word === void 0 && (missing0 = "word") || data.status === void 0 && (missing0 = "status") || data.firstSeenAt === void 0 && (missing0 = "firstSeenAt") || data.lastSeenAt === void 0 && (missing0 = "lastSeenAt") || data.independentCount === void 0 && (missing0 = "independentCount") || data.supportedCount === void 0 && (missing0 = "supportedCount")) {
            validate11.errors = [{ instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: missing0 }, message: "must have required property '" + missing0 + "'" }];
            return false;
          } else {
            const _errs1 = errors;
            for (const key0 in data) {
              if (!func7.call(schema12.properties, key0)) {
                validate11.errors = [{ instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" }];
                return false;
                break;
              }
            }
            if (_errs1 === errors) {
              if (data.previousEvidenceId !== void 0) {
                let data0 = data.previousEvidenceId;
                const _errs2 = errors;
                if (errors === _errs2) {
                  if (errors === _errs2) {
                    if (typeof data0 === "string") {
                      if (func2(data0) > 36) {
                        validate11.errors = [{ instancePath: instancePath + "/previousEvidenceId", schemaPath: "#/properties/previousEvidenceId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                        return false;
                      } else {
                        if (func2(data0) < 36) {
                          validate11.errors = [{ instancePath: instancePath + "/previousEvidenceId", schemaPath: "#/properties/previousEvidenceId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                          return false;
                        } else {
                          if (!formats0.test(data0)) {
                            validate11.errors = [{ instancePath: instancePath + "/previousEvidenceId", schemaPath: "#/properties/previousEvidenceId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                            return false;
                          }
                        }
                      }
                    } else {
                      validate11.errors = [{ instancePath: instancePath + "/previousEvidenceId", schemaPath: "#/properties/previousEvidenceId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                      return false;
                    }
                  }
                }
                var valid0 = _errs2 === errors;
              } else {
                var valid0 = true;
              }
              if (valid0) {
                if (data.questions !== void 0) {
                  let data1 = data.questions;
                  const _errs4 = errors;
                  if (errors === _errs4) {
                    if (Array.isArray(data1)) {
                      if (data1.length > 500) {
                        validate11.errors = [{ instancePath: instancePath + "/questions", schemaPath: "#/properties/questions/maxItems", keyword: "maxItems", params: { limit: 500 }, message: "must NOT have more than 500 items" }];
                        return false;
                      } else {
                        var valid1 = true;
                        const len0 = data1.length;
                        for (let i0 = 0; i0 < len0; i0++) {
                          let data2 = data1[i0];
                          const _errs6 = errors;
                          if (errors === _errs6) {
                            if (data2 && typeof data2 == "object" && !Array.isArray(data2)) {
                              let missing1;
                              if (data2.attemptIndex === void 0 && (missing1 = "attemptIndex") || data2.type === void 0 && (missing1 = "type") || data2.prompt === void 0 && (missing1 = "prompt")) {
                                validate11.errors = [{ instancePath: instancePath + "/questions/" + i0, schemaPath: "#/properties/questions/items/required", keyword: "required", params: { missingProperty: missing1 }, message: "must have required property '" + missing1 + "'" }];
                                return false;
                              } else {
                                const _errs8 = errors;
                                for (const key1 in data2) {
                                  if (!(key1 === "attemptIndex" || key1 === "type" || key1 === "prompt")) {
                                    validate11.errors = [{ instancePath: instancePath + "/questions/" + i0, schemaPath: "#/properties/questions/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key1 }, message: "must NOT have additional properties" }];
                                    return false;
                                    break;
                                  }
                                }
                                if (_errs8 === errors) {
                                  if (data2.attemptIndex !== void 0) {
                                    let data3 = data2.attemptIndex;
                                    const _errs9 = errors;
                                    if (!(typeof data3 == "number" && (!(data3 % 1) && !isNaN(data3)) && isFinite(data3))) {
                                      validate11.errors = [{ instancePath: instancePath + "/questions/" + i0 + "/attemptIndex", schemaPath: "#/properties/questions/items/properties/attemptIndex/type", keyword: "type", params: { type: "integer" }, message: "must be integer" }];
                                      return false;
                                    }
                                    if (errors === _errs9) {
                                      if (typeof data3 == "number" && isFinite(data3)) {
                                        if (data3 > 499 || isNaN(data3)) {
                                          validate11.errors = [{ instancePath: instancePath + "/questions/" + i0 + "/attemptIndex", schemaPath: "#/properties/questions/items/properties/attemptIndex/maximum", keyword: "maximum", params: { comparison: "<=", limit: 499 }, message: "must be <= 499" }];
                                          return false;
                                        } else {
                                          if (data3 < 0 || isNaN(data3)) {
                                            validate11.errors = [{ instancePath: instancePath + "/questions/" + i0 + "/attemptIndex", schemaPath: "#/properties/questions/items/properties/attemptIndex/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" }];
                                            return false;
                                          }
                                        }
                                      }
                                    }
                                    var valid2 = _errs9 === errors;
                                  } else {
                                    var valid2 = true;
                                  }
                                  if (valid2) {
                                    if (data2.type !== void 0) {
                                      let data4 = data2.type;
                                      const _errs11 = errors;
                                      const _errs12 = errors;
                                      let valid3 = false;
                                      const _errs13 = errors;
                                      if (typeof data4 !== "string") {
                                        const err0 = { instancePath: instancePath + "/questions/" + i0 + "/type", schemaPath: "#/properties/questions/items/properties/type/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                        if (vErrors === null) {
                                          vErrors = [err0];
                                        } else {
                                          vErrors.push(err0);
                                        }
                                        errors++;
                                      }
                                      if ("choice" !== data4) {
                                        const err1 = { instancePath: instancePath + "/questions/" + i0 + "/type", schemaPath: "#/properties/questions/items/properties/type/anyOf/0/const", keyword: "const", params: { allowedValue: "choice" }, message: "must be equal to constant" };
                                        if (vErrors === null) {
                                          vErrors = [err1];
                                        } else {
                                          vErrors.push(err1);
                                        }
                                        errors++;
                                      }
                                      var _valid0 = _errs13 === errors;
                                      valid3 = valid3 || _valid0;
                                      if (!valid3) {
                                        const _errs15 = errors;
                                        if (typeof data4 !== "string") {
                                          const err2 = { instancePath: instancePath + "/questions/" + i0 + "/type", schemaPath: "#/properties/questions/items/properties/type/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                          if (vErrors === null) {
                                            vErrors = [err2];
                                          } else {
                                            vErrors.push(err2);
                                          }
                                          errors++;
                                        }
                                        if ("match" !== data4) {
                                          const err3 = { instancePath: instancePath + "/questions/" + i0 + "/type", schemaPath: "#/properties/questions/items/properties/type/anyOf/1/const", keyword: "const", params: { allowedValue: "match" }, message: "must be equal to constant" };
                                          if (vErrors === null) {
                                            vErrors = [err3];
                                          } else {
                                            vErrors.push(err3);
                                          }
                                          errors++;
                                        }
                                        var _valid0 = _errs15 === errors;
                                        valid3 = valid3 || _valid0;
                                        if (!valid3) {
                                          const _errs17 = errors;
                                          if (typeof data4 !== "string") {
                                            const err4 = { instancePath: instancePath + "/questions/" + i0 + "/type", schemaPath: "#/properties/questions/items/properties/type/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                            if (vErrors === null) {
                                              vErrors = [err4];
                                            } else {
                                              vErrors.push(err4);
                                            }
                                            errors++;
                                          }
                                          if ("cloze" !== data4) {
                                            const err5 = { instancePath: instancePath + "/questions/" + i0 + "/type", schemaPath: "#/properties/questions/items/properties/type/anyOf/2/const", keyword: "const", params: { allowedValue: "cloze" }, message: "must be equal to constant" };
                                            if (vErrors === null) {
                                              vErrors = [err5];
                                            } else {
                                              vErrors.push(err5);
                                            }
                                            errors++;
                                          }
                                          var _valid0 = _errs17 === errors;
                                          valid3 = valid3 || _valid0;
                                        }
                                      }
                                      if (!valid3) {
                                        const err6 = { instancePath: instancePath + "/questions/" + i0 + "/type", schemaPath: "#/properties/questions/items/properties/type/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                        if (vErrors === null) {
                                          vErrors = [err6];
                                        } else {
                                          vErrors.push(err6);
                                        }
                                        errors++;
                                        validate11.errors = vErrors;
                                        return false;
                                      } else {
                                        errors = _errs12;
                                        if (vErrors !== null) {
                                          if (_errs12) {
                                            vErrors.length = _errs12;
                                          } else {
                                            vErrors = null;
                                          }
                                        }
                                      }
                                      var valid2 = _errs11 === errors;
                                    } else {
                                      var valid2 = true;
                                    }
                                    if (valid2) {
                                      if (data2.prompt !== void 0) {
                                        let data5 = data2.prompt;
                                        const _errs19 = errors;
                                        if (errors === _errs19) {
                                          if (typeof data5 === "string") {
                                            if (func2(data5) > 1e3) {
                                              validate11.errors = [{ instancePath: instancePath + "/questions/" + i0 + "/prompt", schemaPath: "#/properties/questions/items/properties/prompt/maxLength", keyword: "maxLength", params: { limit: 1e3 }, message: "must NOT have more than 1000 characters" }];
                                              return false;
                                            } else {
                                              if (func2(data5) < 1) {
                                                validate11.errors = [{ instancePath: instancePath + "/questions/" + i0 + "/prompt", schemaPath: "#/properties/questions/items/properties/prompt/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                                return false;
                                              }
                                            }
                                          } else {
                                            validate11.errors = [{ instancePath: instancePath + "/questions/" + i0 + "/prompt", schemaPath: "#/properties/questions/items/properties/prompt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                            return false;
                                          }
                                        }
                                        var valid2 = _errs19 === errors;
                                      } else {
                                        var valid2 = true;
                                      }
                                    }
                                  }
                                }
                              }
                            } else {
                              validate11.errors = [{ instancePath: instancePath + "/questions/" + i0, schemaPath: "#/properties/questions/items/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                              return false;
                            }
                          }
                          var valid1 = _errs6 === errors;
                          if (!valid1) {
                            break;
                          }
                        }
                      }
                    } else {
                      validate11.errors = [{ instancePath: instancePath + "/questions", schemaPath: "#/properties/questions/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                      return false;
                    }
                  }
                  var valid0 = _errs4 === errors;
                } else {
                  var valid0 = true;
                }
                if (valid0) {
                  if (data.wordKey !== void 0) {
                    let data6 = data.wordKey;
                    const _errs21 = errors;
                    if (errors === _errs21) {
                      if (typeof data6 === "string") {
                        if (func2(data6) > 400) {
                          validate11.errors = [{ instancePath: instancePath + "/wordKey", schemaPath: "#/properties/wordKey/maxLength", keyword: "maxLength", params: { limit: 400 }, message: "must NOT have more than 400 characters" }];
                          return false;
                        } else {
                          if (func2(data6) < 1) {
                            validate11.errors = [{ instancePath: instancePath + "/wordKey", schemaPath: "#/properties/wordKey/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                            return false;
                          }
                        }
                      } else {
                        validate11.errors = [{ instancePath: instancePath + "/wordKey", schemaPath: "#/properties/wordKey/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                        return false;
                      }
                    }
                    var valid0 = _errs21 === errors;
                  } else {
                    var valid0 = true;
                  }
                  if (valid0) {
                    if (data.word !== void 0) {
                      let data7 = data.word;
                      const _errs23 = errors;
                      if (errors === _errs23) {
                        if (typeof data7 === "string") {
                          if (func2(data7) > 80) {
                            validate11.errors = [{ instancePath: instancePath + "/word", schemaPath: "#/properties/word/maxLength", keyword: "maxLength", params: { limit: 80 }, message: "must NOT have more than 80 characters" }];
                            return false;
                          } else {
                            if (func2(data7) < 1) {
                              validate11.errors = [{ instancePath: instancePath + "/word", schemaPath: "#/properties/word/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                              return false;
                            }
                          }
                        } else {
                          validate11.errors = [{ instancePath: instancePath + "/word", schemaPath: "#/properties/word/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                          return false;
                        }
                      }
                      var valid0 = _errs23 === errors;
                    } else {
                      var valid0 = true;
                    }
                    if (valid0) {
                      if (data.status !== void 0) {
                        let data8 = data.status;
                        const _errs25 = errors;
                        const _errs26 = errors;
                        let valid4 = false;
                        const _errs27 = errors;
                        if (typeof data8 !== "string") {
                          const err7 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                          if (vErrors === null) {
                            vErrors = [err7];
                          } else {
                            vErrors.push(err7);
                          }
                          errors++;
                        }
                        if ("unpracticed" !== data8) {
                          const err8 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/0/const", keyword: "const", params: { allowedValue: "unpracticed" }, message: "must be equal to constant" };
                          if (vErrors === null) {
                            vErrors = [err8];
                          } else {
                            vErrors.push(err8);
                          }
                          errors++;
                        }
                        var _valid1 = _errs27 === errors;
                        valid4 = valid4 || _valid1;
                        if (!valid4) {
                          const _errs29 = errors;
                          if (typeof data8 !== "string") {
                            const err9 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                            if (vErrors === null) {
                              vErrors = [err9];
                            } else {
                              vErrors.push(err9);
                            }
                            errors++;
                          }
                          if ("needs_retry" !== data8) {
                            const err10 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/1/const", keyword: "const", params: { allowedValue: "needs_retry" }, message: "must be equal to constant" };
                            if (vErrors === null) {
                              vErrors = [err10];
                            } else {
                              vErrors.push(err10);
                            }
                            errors++;
                          }
                          var _valid1 = _errs29 === errors;
                          valid4 = valid4 || _valid1;
                          if (!valid4) {
                            const _errs31 = errors;
                            if (typeof data8 !== "string") {
                              const err11 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                              if (vErrors === null) {
                                vErrors = [err11];
                              } else {
                                vErrors.push(err11);
                              }
                              errors++;
                            }
                            if ("skipped" !== data8) {
                              const err12 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/2/const", keyword: "const", params: { allowedValue: "skipped" }, message: "must be equal to constant" };
                              if (vErrors === null) {
                                vErrors = [err12];
                              } else {
                                vErrors.push(err12);
                              }
                              errors++;
                            }
                            var _valid1 = _errs31 === errors;
                            valid4 = valid4 || _valid1;
                            if (!valid4) {
                              const _errs33 = errors;
                              if (typeof data8 !== "string") {
                                const err13 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/3/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                if (vErrors === null) {
                                  vErrors = [err13];
                                } else {
                                  vErrors.push(err13);
                                }
                                errors++;
                              }
                              if ("independent" !== data8) {
                                const err14 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/3/const", keyword: "const", params: { allowedValue: "independent" }, message: "must be equal to constant" };
                                if (vErrors === null) {
                                  vErrors = [err14];
                                } else {
                                  vErrors.push(err14);
                                }
                                errors++;
                              }
                              var _valid1 = _errs33 === errors;
                              valid4 = valid4 || _valid1;
                              if (!valid4) {
                                const _errs35 = errors;
                                if (typeof data8 !== "string") {
                                  const err15 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/4/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                  if (vErrors === null) {
                                    vErrors = [err15];
                                  } else {
                                    vErrors.push(err15);
                                  }
                                  errors++;
                                }
                                if ("supported" !== data8) {
                                  const err16 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/4/const", keyword: "const", params: { allowedValue: "supported" }, message: "must be equal to constant" };
                                  if (vErrors === null) {
                                    vErrors = [err16];
                                  } else {
                                    vErrors.push(err16);
                                  }
                                  errors++;
                                }
                                var _valid1 = _errs35 === errors;
                                valid4 = valid4 || _valid1;
                                if (!valid4) {
                                  const _errs37 = errors;
                                  if (typeof data8 !== "string") {
                                    const err17 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/5/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                    if (vErrors === null) {
                                      vErrors = [err17];
                                    } else {
                                      vErrors.push(err17);
                                    }
                                    errors++;
                                  }
                                  if ("retry" !== data8) {
                                    const err18 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/5/const", keyword: "const", params: { allowedValue: "retry" }, message: "must be equal to constant" };
                                    if (vErrors === null) {
                                      vErrors = [err18];
                                    } else {
                                      vErrors.push(err18);
                                    }
                                    errors++;
                                  }
                                  var _valid1 = _errs37 === errors;
                                  valid4 = valid4 || _valid1;
                                }
                              }
                            }
                          }
                        }
                        if (!valid4) {
                          const err19 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                          if (vErrors === null) {
                            vErrors = [err19];
                          } else {
                            vErrors.push(err19);
                          }
                          errors++;
                          validate11.errors = vErrors;
                          return false;
                        } else {
                          errors = _errs26;
                          if (vErrors !== null) {
                            if (_errs26) {
                              vErrors.length = _errs26;
                            } else {
                              vErrors = null;
                            }
                          }
                        }
                        var valid0 = _errs25 === errors;
                      } else {
                        var valid0 = true;
                      }
                      if (valid0) {
                        if (data.firstSeenAt !== void 0) {
                          let data9 = data.firstSeenAt;
                          const _errs39 = errors;
                          if (errors === _errs39) {
                            if (errors === _errs39) {
                              if (typeof data9 === "string") {
                                if (func2(data9) > 30) {
                                  validate11.errors = [{ instancePath: instancePath + "/firstSeenAt", schemaPath: "#/properties/firstSeenAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                  return false;
                                } else {
                                  if (!pattern0.test(data9)) {
                                    validate11.errors = [{ instancePath: instancePath + "/firstSeenAt", schemaPath: "#/properties/firstSeenAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                    return false;
                                  } else {
                                    if (!formats4.validate(data9)) {
                                      validate11.errors = [{ instancePath: instancePath + "/firstSeenAt", schemaPath: "#/properties/firstSeenAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                      return false;
                                    }
                                  }
                                }
                              } else {
                                validate11.errors = [{ instancePath: instancePath + "/firstSeenAt", schemaPath: "#/properties/firstSeenAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                return false;
                              }
                            }
                          }
                          var valid0 = _errs39 === errors;
                        } else {
                          var valid0 = true;
                        }
                        if (valid0) {
                          if (data.lastSeenAt !== void 0) {
                            let data10 = data.lastSeenAt;
                            const _errs41 = errors;
                            if (errors === _errs41) {
                              if (errors === _errs41) {
                                if (typeof data10 === "string") {
                                  if (func2(data10) > 30) {
                                    validate11.errors = [{ instancePath: instancePath + "/lastSeenAt", schemaPath: "#/properties/lastSeenAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                    return false;
                                  } else {
                                    if (!pattern0.test(data10)) {
                                      validate11.errors = [{ instancePath: instancePath + "/lastSeenAt", schemaPath: "#/properties/lastSeenAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                      return false;
                                    } else {
                                      if (!formats4.validate(data10)) {
                                        validate11.errors = [{ instancePath: instancePath + "/lastSeenAt", schemaPath: "#/properties/lastSeenAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                        return false;
                                      }
                                    }
                                  }
                                } else {
                                  validate11.errors = [{ instancePath: instancePath + "/lastSeenAt", schemaPath: "#/properties/lastSeenAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                  return false;
                                }
                              }
                            }
                            var valid0 = _errs41 === errors;
                          } else {
                            var valid0 = true;
                          }
                          if (valid0) {
                            if (data.independentCount !== void 0) {
                              let data11 = data.independentCount;
                              const _errs43 = errors;
                              if (!(typeof data11 == "number" && (!(data11 % 1) && !isNaN(data11)) && isFinite(data11))) {
                                validate11.errors = [{ instancePath: instancePath + "/independentCount", schemaPath: "#/properties/independentCount/type", keyword: "type", params: { type: "integer" }, message: "must be integer" }];
                                return false;
                              }
                              if (errors === _errs43) {
                                if (typeof data11 == "number" && isFinite(data11)) {
                                  if (data11 < 0 || isNaN(data11)) {
                                    validate11.errors = [{ instancePath: instancePath + "/independentCount", schemaPath: "#/properties/independentCount/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" }];
                                    return false;
                                  }
                                }
                              }
                              var valid0 = _errs43 === errors;
                            } else {
                              var valid0 = true;
                            }
                            if (valid0) {
                              if (data.supportedCount !== void 0) {
                                let data12 = data.supportedCount;
                                const _errs45 = errors;
                                if (!(typeof data12 == "number" && (!(data12 % 1) && !isNaN(data12)) && isFinite(data12))) {
                                  validate11.errors = [{ instancePath: instancePath + "/supportedCount", schemaPath: "#/properties/supportedCount/type", keyword: "type", params: { type: "integer" }, message: "must be integer" }];
                                  return false;
                                }
                                if (errors === _errs45) {
                                  if (typeof data12 == "number" && isFinite(data12)) {
                                    if (data12 < 0 || isNaN(data12)) {
                                      validate11.errors = [{ instancePath: instancePath + "/supportedCount", schemaPath: "#/properties/supportedCount/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" }];
                                      return false;
                                    }
                                  }
                                }
                                var valid0 = _errs45 === errors;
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
          validate11.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate11.errors = vErrors;
      return errors === 0;
    }
    exports.LearningRecordInput = validate12;
    var schema13 = { "type": "object", "required": ["operationId", "childId", "courseId", "contentVersionId", "status", "startedAt", "finishedAt", "attempts", "wordEvidence"], "properties": { "operationId": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "childId": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "courseId": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "contentVersionId": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "status": { "anyOf": [{ "type": "string", "const": "completed" }, { "type": "string", "const": "ended_early" }] }, "startedAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, "finishedAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, "attempts": { "type": "array", "items": { "type": "object", "required": ["exerciseId", "targetId", "result", "evidence", "createdAt", "support"], "properties": { "exerciseId": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "targetId": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "result": { "anyOf": [{ "type": "string", "const": "correct" }, { "type": "string", "const": "incorrect" }, { "type": "string", "const": "skipped" }] }, "evidence": { "anyOf": [{ "type": "string", "const": "independent" }, { "type": "string", "const": "supported" }, { "type": "string", "const": "retry" }, { "type": "string", "const": "skipped" }] }, "createdAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, "support": { "type": "array", "items": { "anyOf": [{ "type": "string", "const": "hint" }, { "type": "string", "const": "adultHelp" }, { "type": "string", "const": "replay" }] } } }, "additionalProperties": false }, "maxItems": 500 }, "wordEvidence": { "type": "array", "items": { "type": "object", "required": ["wordKey", "word", "status", "firstSeenAt", "lastSeenAt", "independentCount", "supportedCount"], "properties": { "previousEvidenceId": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "questions": { "type": "array", "items": { "type": "object", "required": ["attemptIndex", "type", "prompt"], "properties": { "attemptIndex": { "type": "integer", "minimum": 0, "maximum": 499 }, "type": { "anyOf": [{ "type": "string", "const": "choice" }, { "type": "string", "const": "match" }, { "type": "string", "const": "cloze" }] }, "prompt": { "type": "string", "minLength": 1, "maxLength": 1e3 } }, "additionalProperties": false }, "maxItems": 500 }, "wordKey": { "type": "string", "minLength": 1, "maxLength": 400 }, "word": { "type": "string", "minLength": 1, "maxLength": 80 }, "status": { "anyOf": [{ "type": "string", "const": "unpracticed" }, { "type": "string", "const": "needs_retry" }, { "type": "string", "const": "skipped" }, { "type": "string", "const": "independent" }, { "type": "string", "const": "supported" }, { "type": "string", "const": "retry" }] }, "firstSeenAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, "lastSeenAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, "independentCount": { "type": "integer", "minimum": 0 }, "supportedCount": { "type": "integer", "minimum": 0 } }, "additionalProperties": false }, "maxItems": 100 } }, "additionalProperties": false };
    function validate12(data, { instancePath = "", parentData, parentDataProperty, rootData = data } = {}) {
      let vErrors = null;
      let errors = 0;
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          let missing0;
          if (data.operationId === void 0 && (missing0 = "operationId") || data.childId === void 0 && (missing0 = "childId") || data.courseId === void 0 && (missing0 = "courseId") || data.contentVersionId === void 0 && (missing0 = "contentVersionId") || data.status === void 0 && (missing0 = "status") || data.startedAt === void 0 && (missing0 = "startedAt") || data.finishedAt === void 0 && (missing0 = "finishedAt") || data.attempts === void 0 && (missing0 = "attempts") || data.wordEvidence === void 0 && (missing0 = "wordEvidence")) {
            validate12.errors = [{ instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: missing0 }, message: "must have required property '" + missing0 + "'" }];
            return false;
          } else {
            const _errs1 = errors;
            for (const key0 in data) {
              if (!func7.call(schema13.properties, key0)) {
                validate12.errors = [{ instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" }];
                return false;
                break;
              }
            }
            if (_errs1 === errors) {
              if (data.operationId !== void 0) {
                let data0 = data.operationId;
                const _errs2 = errors;
                if (errors === _errs2) {
                  if (errors === _errs2) {
                    if (typeof data0 === "string") {
                      if (func2(data0) > 36) {
                        validate12.errors = [{ instancePath: instancePath + "/operationId", schemaPath: "#/properties/operationId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                        return false;
                      } else {
                        if (func2(data0) < 36) {
                          validate12.errors = [{ instancePath: instancePath + "/operationId", schemaPath: "#/properties/operationId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                          return false;
                        } else {
                          if (!formats0.test(data0)) {
                            validate12.errors = [{ instancePath: instancePath + "/operationId", schemaPath: "#/properties/operationId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                            return false;
                          }
                        }
                      }
                    } else {
                      validate12.errors = [{ instancePath: instancePath + "/operationId", schemaPath: "#/properties/operationId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                      return false;
                    }
                  }
                }
                var valid0 = _errs2 === errors;
              } else {
                var valid0 = true;
              }
              if (valid0) {
                if (data.childId !== void 0) {
                  let data1 = data.childId;
                  const _errs4 = errors;
                  if (errors === _errs4) {
                    if (errors === _errs4) {
                      if (typeof data1 === "string") {
                        if (func2(data1) > 36) {
                          validate12.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                          return false;
                        } else {
                          if (func2(data1) < 36) {
                            validate12.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                            return false;
                          } else {
                            if (!formats0.test(data1)) {
                              validate12.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                              return false;
                            }
                          }
                        }
                      } else {
                        validate12.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                        return false;
                      }
                    }
                  }
                  var valid0 = _errs4 === errors;
                } else {
                  var valid0 = true;
                }
                if (valid0) {
                  if (data.courseId !== void 0) {
                    let data2 = data.courseId;
                    const _errs6 = errors;
                    if (errors === _errs6) {
                      if (errors === _errs6) {
                        if (typeof data2 === "string") {
                          if (func2(data2) > 36) {
                            validate12.errors = [{ instancePath: instancePath + "/courseId", schemaPath: "#/properties/courseId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                            return false;
                          } else {
                            if (func2(data2) < 36) {
                              validate12.errors = [{ instancePath: instancePath + "/courseId", schemaPath: "#/properties/courseId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                              return false;
                            } else {
                              if (!formats0.test(data2)) {
                                validate12.errors = [{ instancePath: instancePath + "/courseId", schemaPath: "#/properties/courseId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                                return false;
                              }
                            }
                          }
                        } else {
                          validate12.errors = [{ instancePath: instancePath + "/courseId", schemaPath: "#/properties/courseId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                          return false;
                        }
                      }
                    }
                    var valid0 = _errs6 === errors;
                  } else {
                    var valid0 = true;
                  }
                  if (valid0) {
                    if (data.contentVersionId !== void 0) {
                      let data3 = data.contentVersionId;
                      const _errs8 = errors;
                      if (errors === _errs8) {
                        if (errors === _errs8) {
                          if (typeof data3 === "string") {
                            if (func2(data3) > 36) {
                              validate12.errors = [{ instancePath: instancePath + "/contentVersionId", schemaPath: "#/properties/contentVersionId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                              return false;
                            } else {
                              if (func2(data3) < 36) {
                                validate12.errors = [{ instancePath: instancePath + "/contentVersionId", schemaPath: "#/properties/contentVersionId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                                return false;
                              } else {
                                if (!formats0.test(data3)) {
                                  validate12.errors = [{ instancePath: instancePath + "/contentVersionId", schemaPath: "#/properties/contentVersionId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                                  return false;
                                }
                              }
                            }
                          } else {
                            validate12.errors = [{ instancePath: instancePath + "/contentVersionId", schemaPath: "#/properties/contentVersionId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                            return false;
                          }
                        }
                      }
                      var valid0 = _errs8 === errors;
                    } else {
                      var valid0 = true;
                    }
                    if (valid0) {
                      if (data.status !== void 0) {
                        let data4 = data.status;
                        const _errs10 = errors;
                        const _errs11 = errors;
                        let valid1 = false;
                        const _errs12 = errors;
                        if (typeof data4 !== "string") {
                          const err0 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                          if (vErrors === null) {
                            vErrors = [err0];
                          } else {
                            vErrors.push(err0);
                          }
                          errors++;
                        }
                        if ("completed" !== data4) {
                          const err1 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/0/const", keyword: "const", params: { allowedValue: "completed" }, message: "must be equal to constant" };
                          if (vErrors === null) {
                            vErrors = [err1];
                          } else {
                            vErrors.push(err1);
                          }
                          errors++;
                        }
                        var _valid0 = _errs12 === errors;
                        valid1 = valid1 || _valid0;
                        if (!valid1) {
                          const _errs14 = errors;
                          if (typeof data4 !== "string") {
                            const err2 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                            if (vErrors === null) {
                              vErrors = [err2];
                            } else {
                              vErrors.push(err2);
                            }
                            errors++;
                          }
                          if ("ended_early" !== data4) {
                            const err3 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/1/const", keyword: "const", params: { allowedValue: "ended_early" }, message: "must be equal to constant" };
                            if (vErrors === null) {
                              vErrors = [err3];
                            } else {
                              vErrors.push(err3);
                            }
                            errors++;
                          }
                          var _valid0 = _errs14 === errors;
                          valid1 = valid1 || _valid0;
                        }
                        if (!valid1) {
                          const err4 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                          if (vErrors === null) {
                            vErrors = [err4];
                          } else {
                            vErrors.push(err4);
                          }
                          errors++;
                          validate12.errors = vErrors;
                          return false;
                        } else {
                          errors = _errs11;
                          if (vErrors !== null) {
                            if (_errs11) {
                              vErrors.length = _errs11;
                            } else {
                              vErrors = null;
                            }
                          }
                        }
                        var valid0 = _errs10 === errors;
                      } else {
                        var valid0 = true;
                      }
                      if (valid0) {
                        if (data.startedAt !== void 0) {
                          let data5 = data.startedAt;
                          const _errs16 = errors;
                          if (errors === _errs16) {
                            if (errors === _errs16) {
                              if (typeof data5 === "string") {
                                if (func2(data5) > 30) {
                                  validate12.errors = [{ instancePath: instancePath + "/startedAt", schemaPath: "#/properties/startedAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                  return false;
                                } else {
                                  if (!pattern0.test(data5)) {
                                    validate12.errors = [{ instancePath: instancePath + "/startedAt", schemaPath: "#/properties/startedAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                    return false;
                                  } else {
                                    if (!formats4.validate(data5)) {
                                      validate12.errors = [{ instancePath: instancePath + "/startedAt", schemaPath: "#/properties/startedAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                      return false;
                                    }
                                  }
                                }
                              } else {
                                validate12.errors = [{ instancePath: instancePath + "/startedAt", schemaPath: "#/properties/startedAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                return false;
                              }
                            }
                          }
                          var valid0 = _errs16 === errors;
                        } else {
                          var valid0 = true;
                        }
                        if (valid0) {
                          if (data.finishedAt !== void 0) {
                            let data6 = data.finishedAt;
                            const _errs18 = errors;
                            if (errors === _errs18) {
                              if (errors === _errs18) {
                                if (typeof data6 === "string") {
                                  if (func2(data6) > 30) {
                                    validate12.errors = [{ instancePath: instancePath + "/finishedAt", schemaPath: "#/properties/finishedAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                    return false;
                                  } else {
                                    if (!pattern0.test(data6)) {
                                      validate12.errors = [{ instancePath: instancePath + "/finishedAt", schemaPath: "#/properties/finishedAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                      return false;
                                    } else {
                                      if (!formats4.validate(data6)) {
                                        validate12.errors = [{ instancePath: instancePath + "/finishedAt", schemaPath: "#/properties/finishedAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                        return false;
                                      }
                                    }
                                  }
                                } else {
                                  validate12.errors = [{ instancePath: instancePath + "/finishedAt", schemaPath: "#/properties/finishedAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                  return false;
                                }
                              }
                            }
                            var valid0 = _errs18 === errors;
                          } else {
                            var valid0 = true;
                          }
                          if (valid0) {
                            if (data.attempts !== void 0) {
                              let data7 = data.attempts;
                              const _errs20 = errors;
                              if (errors === _errs20) {
                                if (Array.isArray(data7)) {
                                  if (data7.length > 500) {
                                    validate12.errors = [{ instancePath: instancePath + "/attempts", schemaPath: "#/properties/attempts/maxItems", keyword: "maxItems", params: { limit: 500 }, message: "must NOT have more than 500 items" }];
                                    return false;
                                  } else {
                                    var valid2 = true;
                                    const len0 = data7.length;
                                    for (let i0 = 0; i0 < len0; i0++) {
                                      let data8 = data7[i0];
                                      const _errs22 = errors;
                                      if (errors === _errs22) {
                                        if (data8 && typeof data8 == "object" && !Array.isArray(data8)) {
                                          let missing1;
                                          if (data8.exerciseId === void 0 && (missing1 = "exerciseId") || data8.targetId === void 0 && (missing1 = "targetId") || data8.result === void 0 && (missing1 = "result") || data8.evidence === void 0 && (missing1 = "evidence") || data8.createdAt === void 0 && (missing1 = "createdAt") || data8.support === void 0 && (missing1 = "support")) {
                                            validate12.errors = [{ instancePath: instancePath + "/attempts/" + i0, schemaPath: "#/properties/attempts/items/required", keyword: "required", params: { missingProperty: missing1 }, message: "must have required property '" + missing1 + "'" }];
                                            return false;
                                          } else {
                                            const _errs24 = errors;
                                            for (const key1 in data8) {
                                              if (!(key1 === "exerciseId" || key1 === "targetId" || key1 === "result" || key1 === "evidence" || key1 === "createdAt" || key1 === "support")) {
                                                validate12.errors = [{ instancePath: instancePath + "/attempts/" + i0, schemaPath: "#/properties/attempts/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key1 }, message: "must NOT have additional properties" }];
                                                return false;
                                                break;
                                              }
                                            }
                                            if (_errs24 === errors) {
                                              if (data8.exerciseId !== void 0) {
                                                let data9 = data8.exerciseId;
                                                const _errs25 = errors;
                                                if (errors === _errs25) {
                                                  if (errors === _errs25) {
                                                    if (typeof data9 === "string") {
                                                      if (func2(data9) > 36) {
                                                        validate12.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/exerciseId", schemaPath: "#/properties/attempts/items/properties/exerciseId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                                                        return false;
                                                      } else {
                                                        if (func2(data9) < 36) {
                                                          validate12.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/exerciseId", schemaPath: "#/properties/attempts/items/properties/exerciseId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                                                          return false;
                                                        } else {
                                                          if (!formats0.test(data9)) {
                                                            validate12.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/exerciseId", schemaPath: "#/properties/attempts/items/properties/exerciseId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                                                            return false;
                                                          }
                                                        }
                                                      }
                                                    } else {
                                                      validate12.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/exerciseId", schemaPath: "#/properties/attempts/items/properties/exerciseId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                      return false;
                                                    }
                                                  }
                                                }
                                                var valid3 = _errs25 === errors;
                                              } else {
                                                var valid3 = true;
                                              }
                                              if (valid3) {
                                                if (data8.targetId !== void 0) {
                                                  let data10 = data8.targetId;
                                                  const _errs27 = errors;
                                                  if (errors === _errs27) {
                                                    if (errors === _errs27) {
                                                      if (typeof data10 === "string") {
                                                        if (func2(data10) > 36) {
                                                          validate12.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/targetId", schemaPath: "#/properties/attempts/items/properties/targetId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                                                          return false;
                                                        } else {
                                                          if (func2(data10) < 36) {
                                                            validate12.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/targetId", schemaPath: "#/properties/attempts/items/properties/targetId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                                                            return false;
                                                          } else {
                                                            if (!formats0.test(data10)) {
                                                              validate12.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/targetId", schemaPath: "#/properties/attempts/items/properties/targetId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                                                              return false;
                                                            }
                                                          }
                                                        }
                                                      } else {
                                                        validate12.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/targetId", schemaPath: "#/properties/attempts/items/properties/targetId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                        return false;
                                                      }
                                                    }
                                                  }
                                                  var valid3 = _errs27 === errors;
                                                } else {
                                                  var valid3 = true;
                                                }
                                                if (valid3) {
                                                  if (data8.result !== void 0) {
                                                    let data11 = data8.result;
                                                    const _errs29 = errors;
                                                    const _errs30 = errors;
                                                    let valid4 = false;
                                                    const _errs31 = errors;
                                                    if (typeof data11 !== "string") {
                                                      const err5 = { instancePath: instancePath + "/attempts/" + i0 + "/result", schemaPath: "#/properties/attempts/items/properties/result/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                      if (vErrors === null) {
                                                        vErrors = [err5];
                                                      } else {
                                                        vErrors.push(err5);
                                                      }
                                                      errors++;
                                                    }
                                                    if ("correct" !== data11) {
                                                      const err6 = { instancePath: instancePath + "/attempts/" + i0 + "/result", schemaPath: "#/properties/attempts/items/properties/result/anyOf/0/const", keyword: "const", params: { allowedValue: "correct" }, message: "must be equal to constant" };
                                                      if (vErrors === null) {
                                                        vErrors = [err6];
                                                      } else {
                                                        vErrors.push(err6);
                                                      }
                                                      errors++;
                                                    }
                                                    var _valid1 = _errs31 === errors;
                                                    valid4 = valid4 || _valid1;
                                                    if (!valid4) {
                                                      const _errs33 = errors;
                                                      if (typeof data11 !== "string") {
                                                        const err7 = { instancePath: instancePath + "/attempts/" + i0 + "/result", schemaPath: "#/properties/attempts/items/properties/result/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                        if (vErrors === null) {
                                                          vErrors = [err7];
                                                        } else {
                                                          vErrors.push(err7);
                                                        }
                                                        errors++;
                                                      }
                                                      if ("incorrect" !== data11) {
                                                        const err8 = { instancePath: instancePath + "/attempts/" + i0 + "/result", schemaPath: "#/properties/attempts/items/properties/result/anyOf/1/const", keyword: "const", params: { allowedValue: "incorrect" }, message: "must be equal to constant" };
                                                        if (vErrors === null) {
                                                          vErrors = [err8];
                                                        } else {
                                                          vErrors.push(err8);
                                                        }
                                                        errors++;
                                                      }
                                                      var _valid1 = _errs33 === errors;
                                                      valid4 = valid4 || _valid1;
                                                      if (!valid4) {
                                                        const _errs35 = errors;
                                                        if (typeof data11 !== "string") {
                                                          const err9 = { instancePath: instancePath + "/attempts/" + i0 + "/result", schemaPath: "#/properties/attempts/items/properties/result/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                          if (vErrors === null) {
                                                            vErrors = [err9];
                                                          } else {
                                                            vErrors.push(err9);
                                                          }
                                                          errors++;
                                                        }
                                                        if ("skipped" !== data11) {
                                                          const err10 = { instancePath: instancePath + "/attempts/" + i0 + "/result", schemaPath: "#/properties/attempts/items/properties/result/anyOf/2/const", keyword: "const", params: { allowedValue: "skipped" }, message: "must be equal to constant" };
                                                          if (vErrors === null) {
                                                            vErrors = [err10];
                                                          } else {
                                                            vErrors.push(err10);
                                                          }
                                                          errors++;
                                                        }
                                                        var _valid1 = _errs35 === errors;
                                                        valid4 = valid4 || _valid1;
                                                      }
                                                    }
                                                    if (!valid4) {
                                                      const err11 = { instancePath: instancePath + "/attempts/" + i0 + "/result", schemaPath: "#/properties/attempts/items/properties/result/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                                      if (vErrors === null) {
                                                        vErrors = [err11];
                                                      } else {
                                                        vErrors.push(err11);
                                                      }
                                                      errors++;
                                                      validate12.errors = vErrors;
                                                      return false;
                                                    } else {
                                                      errors = _errs30;
                                                      if (vErrors !== null) {
                                                        if (_errs30) {
                                                          vErrors.length = _errs30;
                                                        } else {
                                                          vErrors = null;
                                                        }
                                                      }
                                                    }
                                                    var valid3 = _errs29 === errors;
                                                  } else {
                                                    var valid3 = true;
                                                  }
                                                  if (valid3) {
                                                    if (data8.evidence !== void 0) {
                                                      let data12 = data8.evidence;
                                                      const _errs37 = errors;
                                                      const _errs38 = errors;
                                                      let valid5 = false;
                                                      const _errs39 = errors;
                                                      if (typeof data12 !== "string") {
                                                        const err12 = { instancePath: instancePath + "/attempts/" + i0 + "/evidence", schemaPath: "#/properties/attempts/items/properties/evidence/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                        if (vErrors === null) {
                                                          vErrors = [err12];
                                                        } else {
                                                          vErrors.push(err12);
                                                        }
                                                        errors++;
                                                      }
                                                      if ("independent" !== data12) {
                                                        const err13 = { instancePath: instancePath + "/attempts/" + i0 + "/evidence", schemaPath: "#/properties/attempts/items/properties/evidence/anyOf/0/const", keyword: "const", params: { allowedValue: "independent" }, message: "must be equal to constant" };
                                                        if (vErrors === null) {
                                                          vErrors = [err13];
                                                        } else {
                                                          vErrors.push(err13);
                                                        }
                                                        errors++;
                                                      }
                                                      var _valid2 = _errs39 === errors;
                                                      valid5 = valid5 || _valid2;
                                                      if (!valid5) {
                                                        const _errs41 = errors;
                                                        if (typeof data12 !== "string") {
                                                          const err14 = { instancePath: instancePath + "/attempts/" + i0 + "/evidence", schemaPath: "#/properties/attempts/items/properties/evidence/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                          if (vErrors === null) {
                                                            vErrors = [err14];
                                                          } else {
                                                            vErrors.push(err14);
                                                          }
                                                          errors++;
                                                        }
                                                        if ("supported" !== data12) {
                                                          const err15 = { instancePath: instancePath + "/attempts/" + i0 + "/evidence", schemaPath: "#/properties/attempts/items/properties/evidence/anyOf/1/const", keyword: "const", params: { allowedValue: "supported" }, message: "must be equal to constant" };
                                                          if (vErrors === null) {
                                                            vErrors = [err15];
                                                          } else {
                                                            vErrors.push(err15);
                                                          }
                                                          errors++;
                                                        }
                                                        var _valid2 = _errs41 === errors;
                                                        valid5 = valid5 || _valid2;
                                                        if (!valid5) {
                                                          const _errs43 = errors;
                                                          if (typeof data12 !== "string") {
                                                            const err16 = { instancePath: instancePath + "/attempts/" + i0 + "/evidence", schemaPath: "#/properties/attempts/items/properties/evidence/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                            if (vErrors === null) {
                                                              vErrors = [err16];
                                                            } else {
                                                              vErrors.push(err16);
                                                            }
                                                            errors++;
                                                          }
                                                          if ("retry" !== data12) {
                                                            const err17 = { instancePath: instancePath + "/attempts/" + i0 + "/evidence", schemaPath: "#/properties/attempts/items/properties/evidence/anyOf/2/const", keyword: "const", params: { allowedValue: "retry" }, message: "must be equal to constant" };
                                                            if (vErrors === null) {
                                                              vErrors = [err17];
                                                            } else {
                                                              vErrors.push(err17);
                                                            }
                                                            errors++;
                                                          }
                                                          var _valid2 = _errs43 === errors;
                                                          valid5 = valid5 || _valid2;
                                                          if (!valid5) {
                                                            const _errs45 = errors;
                                                            if (typeof data12 !== "string") {
                                                              const err18 = { instancePath: instancePath + "/attempts/" + i0 + "/evidence", schemaPath: "#/properties/attempts/items/properties/evidence/anyOf/3/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                              if (vErrors === null) {
                                                                vErrors = [err18];
                                                              } else {
                                                                vErrors.push(err18);
                                                              }
                                                              errors++;
                                                            }
                                                            if ("skipped" !== data12) {
                                                              const err19 = { instancePath: instancePath + "/attempts/" + i0 + "/evidence", schemaPath: "#/properties/attempts/items/properties/evidence/anyOf/3/const", keyword: "const", params: { allowedValue: "skipped" }, message: "must be equal to constant" };
                                                              if (vErrors === null) {
                                                                vErrors = [err19];
                                                              } else {
                                                                vErrors.push(err19);
                                                              }
                                                              errors++;
                                                            }
                                                            var _valid2 = _errs45 === errors;
                                                            valid5 = valid5 || _valid2;
                                                          }
                                                        }
                                                      }
                                                      if (!valid5) {
                                                        const err20 = { instancePath: instancePath + "/attempts/" + i0 + "/evidence", schemaPath: "#/properties/attempts/items/properties/evidence/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                                        if (vErrors === null) {
                                                          vErrors = [err20];
                                                        } else {
                                                          vErrors.push(err20);
                                                        }
                                                        errors++;
                                                        validate12.errors = vErrors;
                                                        return false;
                                                      } else {
                                                        errors = _errs38;
                                                        if (vErrors !== null) {
                                                          if (_errs38) {
                                                            vErrors.length = _errs38;
                                                          } else {
                                                            vErrors = null;
                                                          }
                                                        }
                                                      }
                                                      var valid3 = _errs37 === errors;
                                                    } else {
                                                      var valid3 = true;
                                                    }
                                                    if (valid3) {
                                                      if (data8.createdAt !== void 0) {
                                                        let data13 = data8.createdAt;
                                                        const _errs47 = errors;
                                                        if (errors === _errs47) {
                                                          if (errors === _errs47) {
                                                            if (typeof data13 === "string") {
                                                              if (func2(data13) > 30) {
                                                                validate12.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/createdAt", schemaPath: "#/properties/attempts/items/properties/createdAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                                                return false;
                                                              } else {
                                                                if (!pattern0.test(data13)) {
                                                                  validate12.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/createdAt", schemaPath: "#/properties/attempts/items/properties/createdAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                                                  return false;
                                                                } else {
                                                                  if (!formats4.validate(data13)) {
                                                                    validate12.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/createdAt", schemaPath: "#/properties/attempts/items/properties/createdAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                                                    return false;
                                                                  }
                                                                }
                                                              }
                                                            } else {
                                                              validate12.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/createdAt", schemaPath: "#/properties/attempts/items/properties/createdAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                              return false;
                                                            }
                                                          }
                                                        }
                                                        var valid3 = _errs47 === errors;
                                                      } else {
                                                        var valid3 = true;
                                                      }
                                                      if (valid3) {
                                                        if (data8.support !== void 0) {
                                                          let data14 = data8.support;
                                                          const _errs49 = errors;
                                                          if (errors === _errs49) {
                                                            if (Array.isArray(data14)) {
                                                              var valid6 = true;
                                                              const len1 = data14.length;
                                                              for (let i1 = 0; i1 < len1; i1++) {
                                                                let data15 = data14[i1];
                                                                const _errs51 = errors;
                                                                const _errs52 = errors;
                                                                let valid7 = false;
                                                                const _errs53 = errors;
                                                                if (typeof data15 !== "string") {
                                                                  const err21 = { instancePath: instancePath + "/attempts/" + i0 + "/support/" + i1, schemaPath: "#/properties/attempts/items/properties/support/items/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                  if (vErrors === null) {
                                                                    vErrors = [err21];
                                                                  } else {
                                                                    vErrors.push(err21);
                                                                  }
                                                                  errors++;
                                                                }
                                                                if ("hint" !== data15) {
                                                                  const err22 = { instancePath: instancePath + "/attempts/" + i0 + "/support/" + i1, schemaPath: "#/properties/attempts/items/properties/support/items/anyOf/0/const", keyword: "const", params: { allowedValue: "hint" }, message: "must be equal to constant" };
                                                                  if (vErrors === null) {
                                                                    vErrors = [err22];
                                                                  } else {
                                                                    vErrors.push(err22);
                                                                  }
                                                                  errors++;
                                                                }
                                                                var _valid3 = _errs53 === errors;
                                                                valid7 = valid7 || _valid3;
                                                                if (!valid7) {
                                                                  const _errs55 = errors;
                                                                  if (typeof data15 !== "string") {
                                                                    const err23 = { instancePath: instancePath + "/attempts/" + i0 + "/support/" + i1, schemaPath: "#/properties/attempts/items/properties/support/items/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                    if (vErrors === null) {
                                                                      vErrors = [err23];
                                                                    } else {
                                                                      vErrors.push(err23);
                                                                    }
                                                                    errors++;
                                                                  }
                                                                  if ("adultHelp" !== data15) {
                                                                    const err24 = { instancePath: instancePath + "/attempts/" + i0 + "/support/" + i1, schemaPath: "#/properties/attempts/items/properties/support/items/anyOf/1/const", keyword: "const", params: { allowedValue: "adultHelp" }, message: "must be equal to constant" };
                                                                    if (vErrors === null) {
                                                                      vErrors = [err24];
                                                                    } else {
                                                                      vErrors.push(err24);
                                                                    }
                                                                    errors++;
                                                                  }
                                                                  var _valid3 = _errs55 === errors;
                                                                  valid7 = valid7 || _valid3;
                                                                  if (!valid7) {
                                                                    const _errs57 = errors;
                                                                    if (typeof data15 !== "string") {
                                                                      const err25 = { instancePath: instancePath + "/attempts/" + i0 + "/support/" + i1, schemaPath: "#/properties/attempts/items/properties/support/items/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                      if (vErrors === null) {
                                                                        vErrors = [err25];
                                                                      } else {
                                                                        vErrors.push(err25);
                                                                      }
                                                                      errors++;
                                                                    }
                                                                    if ("replay" !== data15) {
                                                                      const err26 = { instancePath: instancePath + "/attempts/" + i0 + "/support/" + i1, schemaPath: "#/properties/attempts/items/properties/support/items/anyOf/2/const", keyword: "const", params: { allowedValue: "replay" }, message: "must be equal to constant" };
                                                                      if (vErrors === null) {
                                                                        vErrors = [err26];
                                                                      } else {
                                                                        vErrors.push(err26);
                                                                      }
                                                                      errors++;
                                                                    }
                                                                    var _valid3 = _errs57 === errors;
                                                                    valid7 = valid7 || _valid3;
                                                                  }
                                                                }
                                                                if (!valid7) {
                                                                  const err27 = { instancePath: instancePath + "/attempts/" + i0 + "/support/" + i1, schemaPath: "#/properties/attempts/items/properties/support/items/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                                                  if (vErrors === null) {
                                                                    vErrors = [err27];
                                                                  } else {
                                                                    vErrors.push(err27);
                                                                  }
                                                                  errors++;
                                                                  validate12.errors = vErrors;
                                                                  return false;
                                                                } else {
                                                                  errors = _errs52;
                                                                  if (vErrors !== null) {
                                                                    if (_errs52) {
                                                                      vErrors.length = _errs52;
                                                                    } else {
                                                                      vErrors = null;
                                                                    }
                                                                  }
                                                                }
                                                                var valid6 = _errs51 === errors;
                                                                if (!valid6) {
                                                                  break;
                                                                }
                                                              }
                                                            } else {
                                                              validate12.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/support", schemaPath: "#/properties/attempts/items/properties/support/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                                                              return false;
                                                            }
                                                          }
                                                          var valid3 = _errs49 === errors;
                                                        } else {
                                                          var valid3 = true;
                                                        }
                                                      }
                                                    }
                                                  }
                                                }
                                              }
                                            }
                                          }
                                        } else {
                                          validate12.errors = [{ instancePath: instancePath + "/attempts/" + i0, schemaPath: "#/properties/attempts/items/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                                          return false;
                                        }
                                      }
                                      var valid2 = _errs22 === errors;
                                      if (!valid2) {
                                        break;
                                      }
                                    }
                                  }
                                } else {
                                  validate12.errors = [{ instancePath: instancePath + "/attempts", schemaPath: "#/properties/attempts/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                                  return false;
                                }
                              }
                              var valid0 = _errs20 === errors;
                            } else {
                              var valid0 = true;
                            }
                            if (valid0) {
                              if (data.wordEvidence !== void 0) {
                                let data16 = data.wordEvidence;
                                const _errs59 = errors;
                                if (errors === _errs59) {
                                  if (Array.isArray(data16)) {
                                    if (data16.length > 100) {
                                      validate12.errors = [{ instancePath: instancePath + "/wordEvidence", schemaPath: "#/properties/wordEvidence/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" }];
                                      return false;
                                    } else {
                                      var valid8 = true;
                                      const len2 = data16.length;
                                      for (let i2 = 0; i2 < len2; i2++) {
                                        let data17 = data16[i2];
                                        const _errs61 = errors;
                                        if (errors === _errs61) {
                                          if (data17 && typeof data17 == "object" && !Array.isArray(data17)) {
                                            let missing2;
                                            if (data17.wordKey === void 0 && (missing2 = "wordKey") || data17.word === void 0 && (missing2 = "word") || data17.status === void 0 && (missing2 = "status") || data17.firstSeenAt === void 0 && (missing2 = "firstSeenAt") || data17.lastSeenAt === void 0 && (missing2 = "lastSeenAt") || data17.independentCount === void 0 && (missing2 = "independentCount") || data17.supportedCount === void 0 && (missing2 = "supportedCount")) {
                                              validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2, schemaPath: "#/properties/wordEvidence/items/required", keyword: "required", params: { missingProperty: missing2 }, message: "must have required property '" + missing2 + "'" }];
                                              return false;
                                            } else {
                                              const _errs63 = errors;
                                              for (const key2 in data17) {
                                                if (!func7.call(schema13.properties.wordEvidence.items.properties, key2)) {
                                                  validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2, schemaPath: "#/properties/wordEvidence/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key2 }, message: "must NOT have additional properties" }];
                                                  return false;
                                                  break;
                                                }
                                              }
                                              if (_errs63 === errors) {
                                                if (data17.previousEvidenceId !== void 0) {
                                                  let data18 = data17.previousEvidenceId;
                                                  const _errs64 = errors;
                                                  if (errors === _errs64) {
                                                    if (errors === _errs64) {
                                                      if (typeof data18 === "string") {
                                                        if (func2(data18) > 36) {
                                                          validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/previousEvidenceId", schemaPath: "#/properties/wordEvidence/items/properties/previousEvidenceId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                                                          return false;
                                                        } else {
                                                          if (func2(data18) < 36) {
                                                            validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/previousEvidenceId", schemaPath: "#/properties/wordEvidence/items/properties/previousEvidenceId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                                                            return false;
                                                          } else {
                                                            if (!formats0.test(data18)) {
                                                              validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/previousEvidenceId", schemaPath: "#/properties/wordEvidence/items/properties/previousEvidenceId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                                                              return false;
                                                            }
                                                          }
                                                        }
                                                      } else {
                                                        validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/previousEvidenceId", schemaPath: "#/properties/wordEvidence/items/properties/previousEvidenceId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                        return false;
                                                      }
                                                    }
                                                  }
                                                  var valid9 = _errs64 === errors;
                                                } else {
                                                  var valid9 = true;
                                                }
                                                if (valid9) {
                                                  if (data17.questions !== void 0) {
                                                    let data19 = data17.questions;
                                                    const _errs66 = errors;
                                                    if (errors === _errs66) {
                                                      if (Array.isArray(data19)) {
                                                        if (data19.length > 500) {
                                                          validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/questions", schemaPath: "#/properties/wordEvidence/items/properties/questions/maxItems", keyword: "maxItems", params: { limit: 500 }, message: "must NOT have more than 500 items" }];
                                                          return false;
                                                        } else {
                                                          var valid10 = true;
                                                          const len3 = data19.length;
                                                          for (let i3 = 0; i3 < len3; i3++) {
                                                            let data20 = data19[i3];
                                                            const _errs68 = errors;
                                                            if (errors === _errs68) {
                                                              if (data20 && typeof data20 == "object" && !Array.isArray(data20)) {
                                                                let missing3;
                                                                if (data20.attemptIndex === void 0 && (missing3 = "attemptIndex") || data20.type === void 0 && (missing3 = "type") || data20.prompt === void 0 && (missing3 = "prompt")) {
                                                                  validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3, schemaPath: "#/properties/wordEvidence/items/properties/questions/items/required", keyword: "required", params: { missingProperty: missing3 }, message: "must have required property '" + missing3 + "'" }];
                                                                  return false;
                                                                } else {
                                                                  const _errs70 = errors;
                                                                  for (const key3 in data20) {
                                                                    if (!(key3 === "attemptIndex" || key3 === "type" || key3 === "prompt")) {
                                                                      validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3, schemaPath: "#/properties/wordEvidence/items/properties/questions/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key3 }, message: "must NOT have additional properties" }];
                                                                      return false;
                                                                      break;
                                                                    }
                                                                  }
                                                                  if (_errs70 === errors) {
                                                                    if (data20.attemptIndex !== void 0) {
                                                                      let data21 = data20.attemptIndex;
                                                                      const _errs71 = errors;
                                                                      if (!(typeof data21 == "number" && (!(data21 % 1) && !isNaN(data21)) && isFinite(data21))) {
                                                                        validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/attemptIndex", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/attemptIndex/type", keyword: "type", params: { type: "integer" }, message: "must be integer" }];
                                                                        return false;
                                                                      }
                                                                      if (errors === _errs71) {
                                                                        if (typeof data21 == "number" && isFinite(data21)) {
                                                                          if (data21 > 499 || isNaN(data21)) {
                                                                            validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/attemptIndex", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/attemptIndex/maximum", keyword: "maximum", params: { comparison: "<=", limit: 499 }, message: "must be <= 499" }];
                                                                            return false;
                                                                          } else {
                                                                            if (data21 < 0 || isNaN(data21)) {
                                                                              validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/attemptIndex", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/attemptIndex/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" }];
                                                                              return false;
                                                                            }
                                                                          }
                                                                        }
                                                                      }
                                                                      var valid11 = _errs71 === errors;
                                                                    } else {
                                                                      var valid11 = true;
                                                                    }
                                                                    if (valid11) {
                                                                      if (data20.type !== void 0) {
                                                                        let data22 = data20.type;
                                                                        const _errs73 = errors;
                                                                        const _errs74 = errors;
                                                                        let valid12 = false;
                                                                        const _errs75 = errors;
                                                                        if (typeof data22 !== "string") {
                                                                          const err28 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/type", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/type/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                          if (vErrors === null) {
                                                                            vErrors = [err28];
                                                                          } else {
                                                                            vErrors.push(err28);
                                                                          }
                                                                          errors++;
                                                                        }
                                                                        if ("choice" !== data22) {
                                                                          const err29 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/type", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/type/anyOf/0/const", keyword: "const", params: { allowedValue: "choice" }, message: "must be equal to constant" };
                                                                          if (vErrors === null) {
                                                                            vErrors = [err29];
                                                                          } else {
                                                                            vErrors.push(err29);
                                                                          }
                                                                          errors++;
                                                                        }
                                                                        var _valid4 = _errs75 === errors;
                                                                        valid12 = valid12 || _valid4;
                                                                        if (!valid12) {
                                                                          const _errs77 = errors;
                                                                          if (typeof data22 !== "string") {
                                                                            const err30 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/type", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/type/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                            if (vErrors === null) {
                                                                              vErrors = [err30];
                                                                            } else {
                                                                              vErrors.push(err30);
                                                                            }
                                                                            errors++;
                                                                          }
                                                                          if ("match" !== data22) {
                                                                            const err31 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/type", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/type/anyOf/1/const", keyword: "const", params: { allowedValue: "match" }, message: "must be equal to constant" };
                                                                            if (vErrors === null) {
                                                                              vErrors = [err31];
                                                                            } else {
                                                                              vErrors.push(err31);
                                                                            }
                                                                            errors++;
                                                                          }
                                                                          var _valid4 = _errs77 === errors;
                                                                          valid12 = valid12 || _valid4;
                                                                          if (!valid12) {
                                                                            const _errs79 = errors;
                                                                            if (typeof data22 !== "string") {
                                                                              const err32 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/type", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/type/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                              if (vErrors === null) {
                                                                                vErrors = [err32];
                                                                              } else {
                                                                                vErrors.push(err32);
                                                                              }
                                                                              errors++;
                                                                            }
                                                                            if ("cloze" !== data22) {
                                                                              const err33 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/type", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/type/anyOf/2/const", keyword: "const", params: { allowedValue: "cloze" }, message: "must be equal to constant" };
                                                                              if (vErrors === null) {
                                                                                vErrors = [err33];
                                                                              } else {
                                                                                vErrors.push(err33);
                                                                              }
                                                                              errors++;
                                                                            }
                                                                            var _valid4 = _errs79 === errors;
                                                                            valid12 = valid12 || _valid4;
                                                                          }
                                                                        }
                                                                        if (!valid12) {
                                                                          const err34 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/type", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/type/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                                                          if (vErrors === null) {
                                                                            vErrors = [err34];
                                                                          } else {
                                                                            vErrors.push(err34);
                                                                          }
                                                                          errors++;
                                                                          validate12.errors = vErrors;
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
                                                                        var valid11 = _errs73 === errors;
                                                                      } else {
                                                                        var valid11 = true;
                                                                      }
                                                                      if (valid11) {
                                                                        if (data20.prompt !== void 0) {
                                                                          let data23 = data20.prompt;
                                                                          const _errs81 = errors;
                                                                          if (errors === _errs81) {
                                                                            if (typeof data23 === "string") {
                                                                              if (func2(data23) > 1e3) {
                                                                                validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/prompt", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/prompt/maxLength", keyword: "maxLength", params: { limit: 1e3 }, message: "must NOT have more than 1000 characters" }];
                                                                                return false;
                                                                              } else {
                                                                                if (func2(data23) < 1) {
                                                                                  validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/prompt", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/prompt/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                                                                  return false;
                                                                                }
                                                                              }
                                                                            } else {
                                                                              validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/prompt", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/prompt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                              return false;
                                                                            }
                                                                          }
                                                                          var valid11 = _errs81 === errors;
                                                                        } else {
                                                                          var valid11 = true;
                                                                        }
                                                                      }
                                                                    }
                                                                  }
                                                                }
                                                              } else {
                                                                validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3, schemaPath: "#/properties/wordEvidence/items/properties/questions/items/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                                                                return false;
                                                              }
                                                            }
                                                            var valid10 = _errs68 === errors;
                                                            if (!valid10) {
                                                              break;
                                                            }
                                                          }
                                                        }
                                                      } else {
                                                        validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/questions", schemaPath: "#/properties/wordEvidence/items/properties/questions/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                                                        return false;
                                                      }
                                                    }
                                                    var valid9 = _errs66 === errors;
                                                  } else {
                                                    var valid9 = true;
                                                  }
                                                  if (valid9) {
                                                    if (data17.wordKey !== void 0) {
                                                      let data24 = data17.wordKey;
                                                      const _errs83 = errors;
                                                      if (errors === _errs83) {
                                                        if (typeof data24 === "string") {
                                                          if (func2(data24) > 400) {
                                                            validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/wordKey", schemaPath: "#/properties/wordEvidence/items/properties/wordKey/maxLength", keyword: "maxLength", params: { limit: 400 }, message: "must NOT have more than 400 characters" }];
                                                            return false;
                                                          } else {
                                                            if (func2(data24) < 1) {
                                                              validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/wordKey", schemaPath: "#/properties/wordEvidence/items/properties/wordKey/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                                              return false;
                                                            }
                                                          }
                                                        } else {
                                                          validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/wordKey", schemaPath: "#/properties/wordEvidence/items/properties/wordKey/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                          return false;
                                                        }
                                                      }
                                                      var valid9 = _errs83 === errors;
                                                    } else {
                                                      var valid9 = true;
                                                    }
                                                    if (valid9) {
                                                      if (data17.word !== void 0) {
                                                        let data25 = data17.word;
                                                        const _errs85 = errors;
                                                        if (errors === _errs85) {
                                                          if (typeof data25 === "string") {
                                                            if (func2(data25) > 80) {
                                                              validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/word", schemaPath: "#/properties/wordEvidence/items/properties/word/maxLength", keyword: "maxLength", params: { limit: 80 }, message: "must NOT have more than 80 characters" }];
                                                              return false;
                                                            } else {
                                                              if (func2(data25) < 1) {
                                                                validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/word", schemaPath: "#/properties/wordEvidence/items/properties/word/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                                                return false;
                                                              }
                                                            }
                                                          } else {
                                                            validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/word", schemaPath: "#/properties/wordEvidence/items/properties/word/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                            return false;
                                                          }
                                                        }
                                                        var valid9 = _errs85 === errors;
                                                      } else {
                                                        var valid9 = true;
                                                      }
                                                      if (valid9) {
                                                        if (data17.status !== void 0) {
                                                          let data26 = data17.status;
                                                          const _errs87 = errors;
                                                          const _errs88 = errors;
                                                          let valid13 = false;
                                                          const _errs89 = errors;
                                                          if (typeof data26 !== "string") {
                                                            const err35 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                            if (vErrors === null) {
                                                              vErrors = [err35];
                                                            } else {
                                                              vErrors.push(err35);
                                                            }
                                                            errors++;
                                                          }
                                                          if ("unpracticed" !== data26) {
                                                            const err36 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf/0/const", keyword: "const", params: { allowedValue: "unpracticed" }, message: "must be equal to constant" };
                                                            if (vErrors === null) {
                                                              vErrors = [err36];
                                                            } else {
                                                              vErrors.push(err36);
                                                            }
                                                            errors++;
                                                          }
                                                          var _valid5 = _errs89 === errors;
                                                          valid13 = valid13 || _valid5;
                                                          if (!valid13) {
                                                            const _errs91 = errors;
                                                            if (typeof data26 !== "string") {
                                                              const err37 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                              if (vErrors === null) {
                                                                vErrors = [err37];
                                                              } else {
                                                                vErrors.push(err37);
                                                              }
                                                              errors++;
                                                            }
                                                            if ("needs_retry" !== data26) {
                                                              const err38 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf/1/const", keyword: "const", params: { allowedValue: "needs_retry" }, message: "must be equal to constant" };
                                                              if (vErrors === null) {
                                                                vErrors = [err38];
                                                              } else {
                                                                vErrors.push(err38);
                                                              }
                                                              errors++;
                                                            }
                                                            var _valid5 = _errs91 === errors;
                                                            valid13 = valid13 || _valid5;
                                                            if (!valid13) {
                                                              const _errs93 = errors;
                                                              if (typeof data26 !== "string") {
                                                                const err39 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                if (vErrors === null) {
                                                                  vErrors = [err39];
                                                                } else {
                                                                  vErrors.push(err39);
                                                                }
                                                                errors++;
                                                              }
                                                              if ("skipped" !== data26) {
                                                                const err40 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf/2/const", keyword: "const", params: { allowedValue: "skipped" }, message: "must be equal to constant" };
                                                                if (vErrors === null) {
                                                                  vErrors = [err40];
                                                                } else {
                                                                  vErrors.push(err40);
                                                                }
                                                                errors++;
                                                              }
                                                              var _valid5 = _errs93 === errors;
                                                              valid13 = valid13 || _valid5;
                                                              if (!valid13) {
                                                                const _errs95 = errors;
                                                                if (typeof data26 !== "string") {
                                                                  const err41 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf/3/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                  if (vErrors === null) {
                                                                    vErrors = [err41];
                                                                  } else {
                                                                    vErrors.push(err41);
                                                                  }
                                                                  errors++;
                                                                }
                                                                if ("independent" !== data26) {
                                                                  const err42 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf/3/const", keyword: "const", params: { allowedValue: "independent" }, message: "must be equal to constant" };
                                                                  if (vErrors === null) {
                                                                    vErrors = [err42];
                                                                  } else {
                                                                    vErrors.push(err42);
                                                                  }
                                                                  errors++;
                                                                }
                                                                var _valid5 = _errs95 === errors;
                                                                valid13 = valid13 || _valid5;
                                                                if (!valid13) {
                                                                  const _errs97 = errors;
                                                                  if (typeof data26 !== "string") {
                                                                    const err43 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf/4/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                    if (vErrors === null) {
                                                                      vErrors = [err43];
                                                                    } else {
                                                                      vErrors.push(err43);
                                                                    }
                                                                    errors++;
                                                                  }
                                                                  if ("supported" !== data26) {
                                                                    const err44 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf/4/const", keyword: "const", params: { allowedValue: "supported" }, message: "must be equal to constant" };
                                                                    if (vErrors === null) {
                                                                      vErrors = [err44];
                                                                    } else {
                                                                      vErrors.push(err44);
                                                                    }
                                                                    errors++;
                                                                  }
                                                                  var _valid5 = _errs97 === errors;
                                                                  valid13 = valid13 || _valid5;
                                                                  if (!valid13) {
                                                                    const _errs99 = errors;
                                                                    if (typeof data26 !== "string") {
                                                                      const err45 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf/5/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                      if (vErrors === null) {
                                                                        vErrors = [err45];
                                                                      } else {
                                                                        vErrors.push(err45);
                                                                      }
                                                                      errors++;
                                                                    }
                                                                    if ("retry" !== data26) {
                                                                      const err46 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf/5/const", keyword: "const", params: { allowedValue: "retry" }, message: "must be equal to constant" };
                                                                      if (vErrors === null) {
                                                                        vErrors = [err46];
                                                                      } else {
                                                                        vErrors.push(err46);
                                                                      }
                                                                      errors++;
                                                                    }
                                                                    var _valid5 = _errs99 === errors;
                                                                    valid13 = valid13 || _valid5;
                                                                  }
                                                                }
                                                              }
                                                            }
                                                          }
                                                          if (!valid13) {
                                                            const err47 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                                            if (vErrors === null) {
                                                              vErrors = [err47];
                                                            } else {
                                                              vErrors.push(err47);
                                                            }
                                                            errors++;
                                                            validate12.errors = vErrors;
                                                            return false;
                                                          } else {
                                                            errors = _errs88;
                                                            if (vErrors !== null) {
                                                              if (_errs88) {
                                                                vErrors.length = _errs88;
                                                              } else {
                                                                vErrors = null;
                                                              }
                                                            }
                                                          }
                                                          var valid9 = _errs87 === errors;
                                                        } else {
                                                          var valid9 = true;
                                                        }
                                                        if (valid9) {
                                                          if (data17.firstSeenAt !== void 0) {
                                                            let data27 = data17.firstSeenAt;
                                                            const _errs101 = errors;
                                                            if (errors === _errs101) {
                                                              if (errors === _errs101) {
                                                                if (typeof data27 === "string") {
                                                                  if (func2(data27) > 30) {
                                                                    validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/firstSeenAt", schemaPath: "#/properties/wordEvidence/items/properties/firstSeenAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                                                    return false;
                                                                  } else {
                                                                    if (!pattern0.test(data27)) {
                                                                      validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/firstSeenAt", schemaPath: "#/properties/wordEvidence/items/properties/firstSeenAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                                                      return false;
                                                                    } else {
                                                                      if (!formats4.validate(data27)) {
                                                                        validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/firstSeenAt", schemaPath: "#/properties/wordEvidence/items/properties/firstSeenAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                                                        return false;
                                                                      }
                                                                    }
                                                                  }
                                                                } else {
                                                                  validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/firstSeenAt", schemaPath: "#/properties/wordEvidence/items/properties/firstSeenAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                  return false;
                                                                }
                                                              }
                                                            }
                                                            var valid9 = _errs101 === errors;
                                                          } else {
                                                            var valid9 = true;
                                                          }
                                                          if (valid9) {
                                                            if (data17.lastSeenAt !== void 0) {
                                                              let data28 = data17.lastSeenAt;
                                                              const _errs103 = errors;
                                                              if (errors === _errs103) {
                                                                if (errors === _errs103) {
                                                                  if (typeof data28 === "string") {
                                                                    if (func2(data28) > 30) {
                                                                      validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/lastSeenAt", schemaPath: "#/properties/wordEvidence/items/properties/lastSeenAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                                                      return false;
                                                                    } else {
                                                                      if (!pattern0.test(data28)) {
                                                                        validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/lastSeenAt", schemaPath: "#/properties/wordEvidence/items/properties/lastSeenAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                                                        return false;
                                                                      } else {
                                                                        if (!formats4.validate(data28)) {
                                                                          validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/lastSeenAt", schemaPath: "#/properties/wordEvidence/items/properties/lastSeenAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                                                          return false;
                                                                        }
                                                                      }
                                                                    }
                                                                  } else {
                                                                    validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/lastSeenAt", schemaPath: "#/properties/wordEvidence/items/properties/lastSeenAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                    return false;
                                                                  }
                                                                }
                                                              }
                                                              var valid9 = _errs103 === errors;
                                                            } else {
                                                              var valid9 = true;
                                                            }
                                                            if (valid9) {
                                                              if (data17.independentCount !== void 0) {
                                                                let data29 = data17.independentCount;
                                                                const _errs105 = errors;
                                                                if (!(typeof data29 == "number" && (!(data29 % 1) && !isNaN(data29)) && isFinite(data29))) {
                                                                  validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/independentCount", schemaPath: "#/properties/wordEvidence/items/properties/independentCount/type", keyword: "type", params: { type: "integer" }, message: "must be integer" }];
                                                                  return false;
                                                                }
                                                                if (errors === _errs105) {
                                                                  if (typeof data29 == "number" && isFinite(data29)) {
                                                                    if (data29 < 0 || isNaN(data29)) {
                                                                      validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/independentCount", schemaPath: "#/properties/wordEvidence/items/properties/independentCount/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" }];
                                                                      return false;
                                                                    }
                                                                  }
                                                                }
                                                                var valid9 = _errs105 === errors;
                                                              } else {
                                                                var valid9 = true;
                                                              }
                                                              if (valid9) {
                                                                if (data17.supportedCount !== void 0) {
                                                                  let data30 = data17.supportedCount;
                                                                  const _errs107 = errors;
                                                                  if (!(typeof data30 == "number" && (!(data30 % 1) && !isNaN(data30)) && isFinite(data30))) {
                                                                    validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/supportedCount", schemaPath: "#/properties/wordEvidence/items/properties/supportedCount/type", keyword: "type", params: { type: "integer" }, message: "must be integer" }];
                                                                    return false;
                                                                  }
                                                                  if (errors === _errs107) {
                                                                    if (typeof data30 == "number" && isFinite(data30)) {
                                                                      if (data30 < 0 || isNaN(data30)) {
                                                                        validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/supportedCount", schemaPath: "#/properties/wordEvidence/items/properties/supportedCount/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" }];
                                                                        return false;
                                                                      }
                                                                    }
                                                                  }
                                                                  var valid9 = _errs107 === errors;
                                                                } else {
                                                                  var valid9 = true;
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
                                            validate12.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2, schemaPath: "#/properties/wordEvidence/items/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                                            return false;
                                          }
                                        }
                                        var valid8 = _errs61 === errors;
                                        if (!valid8) {
                                          break;
                                        }
                                      }
                                    }
                                  } else {
                                    validate12.errors = [{ instancePath: instancePath + "/wordEvidence", schemaPath: "#/properties/wordEvidence/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                                    return false;
                                  }
                                }
                                var valid0 = _errs59 === errors;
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
          validate12.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate12.errors = vErrors;
      return errors === 0;
    }
    exports.LearningRecord = validate13;
    var schema14 = { "type": "object", "required": ["id", "familyId", "childId", "courseId", "contentVersionId", "schemaVersion", "status", "startedAt", "finishedAt", "attempts", "wordEvidence"], "properties": { "id": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "familyId": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "childId": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "courseId": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "contentVersionId": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "schemaVersion": { "type": "number", "const": 1 }, "status": { "anyOf": [{ "type": "string", "const": "completed" }, { "type": "string", "const": "ended_early" }] }, "startedAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, "finishedAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, "attempts": { "type": "array", "items": { "type": "object", "required": ["exerciseId", "targetId", "result", "evidence", "createdAt", "support"], "properties": { "exerciseId": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "targetId": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "result": { "anyOf": [{ "type": "string", "const": "correct" }, { "type": "string", "const": "incorrect" }, { "type": "string", "const": "skipped" }] }, "evidence": { "anyOf": [{ "type": "string", "const": "independent" }, { "type": "string", "const": "supported" }, { "type": "string", "const": "retry" }, { "type": "string", "const": "skipped" }] }, "createdAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, "support": { "type": "array", "items": { "anyOf": [{ "type": "string", "const": "hint" }, { "type": "string", "const": "adultHelp" }, { "type": "string", "const": "replay" }] } } }, "additionalProperties": false }, "maxItems": 500 }, "wordEvidence": { "type": "array", "items": { "type": "object", "required": ["wordKey", "word", "status", "firstSeenAt", "lastSeenAt", "independentCount", "supportedCount"], "properties": { "previousEvidenceId": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "questions": { "type": "array", "items": { "type": "object", "required": ["attemptIndex", "type", "prompt"], "properties": { "attemptIndex": { "type": "integer", "minimum": 0, "maximum": 499 }, "type": { "anyOf": [{ "type": "string", "const": "choice" }, { "type": "string", "const": "match" }, { "type": "string", "const": "cloze" }] }, "prompt": { "type": "string", "minLength": 1, "maxLength": 1e3 } }, "additionalProperties": false }, "maxItems": 500 }, "wordKey": { "type": "string", "minLength": 1, "maxLength": 400 }, "word": { "type": "string", "minLength": 1, "maxLength": 80 }, "status": { "anyOf": [{ "type": "string", "const": "unpracticed" }, { "type": "string", "const": "needs_retry" }, { "type": "string", "const": "skipped" }, { "type": "string", "const": "independent" }, { "type": "string", "const": "supported" }, { "type": "string", "const": "retry" }] }, "firstSeenAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, "lastSeenAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, "independentCount": { "type": "integer", "minimum": 0 }, "supportedCount": { "type": "integer", "minimum": 0 } }, "additionalProperties": false }, "maxItems": 100 } }, "additionalProperties": false };
    function validate13(data, { instancePath = "", parentData, parentDataProperty, rootData = data } = {}) {
      let vErrors = null;
      let errors = 0;
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          let missing0;
          if (data.id === void 0 && (missing0 = "id") || data.familyId === void 0 && (missing0 = "familyId") || data.childId === void 0 && (missing0 = "childId") || data.courseId === void 0 && (missing0 = "courseId") || data.contentVersionId === void 0 && (missing0 = "contentVersionId") || data.schemaVersion === void 0 && (missing0 = "schemaVersion") || data.status === void 0 && (missing0 = "status") || data.startedAt === void 0 && (missing0 = "startedAt") || data.finishedAt === void 0 && (missing0 = "finishedAt") || data.attempts === void 0 && (missing0 = "attempts") || data.wordEvidence === void 0 && (missing0 = "wordEvidence")) {
            validate13.errors = [{ instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: missing0 }, message: "must have required property '" + missing0 + "'" }];
            return false;
          } else {
            const _errs1 = errors;
            for (const key0 in data) {
              if (!func7.call(schema14.properties, key0)) {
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
                if (data.familyId !== void 0) {
                  let data1 = data.familyId;
                  const _errs4 = errors;
                  if (errors === _errs4) {
                    if (errors === _errs4) {
                      if (typeof data1 === "string") {
                        if (func2(data1) > 36) {
                          validate13.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                          return false;
                        } else {
                          if (func2(data1) < 36) {
                            validate13.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                            return false;
                          } else {
                            if (!formats0.test(data1)) {
                              validate13.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                              return false;
                            }
                          }
                        }
                      } else {
                        validate13.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                        return false;
                      }
                    }
                  }
                  var valid0 = _errs4 === errors;
                } else {
                  var valid0 = true;
                }
                if (valid0) {
                  if (data.childId !== void 0) {
                    let data2 = data.childId;
                    const _errs6 = errors;
                    if (errors === _errs6) {
                      if (errors === _errs6) {
                        if (typeof data2 === "string") {
                          if (func2(data2) > 36) {
                            validate13.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                            return false;
                          } else {
                            if (func2(data2) < 36) {
                              validate13.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                              return false;
                            } else {
                              if (!formats0.test(data2)) {
                                validate13.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                                return false;
                              }
                            }
                          }
                        } else {
                          validate13.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                          return false;
                        }
                      }
                    }
                    var valid0 = _errs6 === errors;
                  } else {
                    var valid0 = true;
                  }
                  if (valid0) {
                    if (data.courseId !== void 0) {
                      let data3 = data.courseId;
                      const _errs8 = errors;
                      if (errors === _errs8) {
                        if (errors === _errs8) {
                          if (typeof data3 === "string") {
                            if (func2(data3) > 36) {
                              validate13.errors = [{ instancePath: instancePath + "/courseId", schemaPath: "#/properties/courseId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                              return false;
                            } else {
                              if (func2(data3) < 36) {
                                validate13.errors = [{ instancePath: instancePath + "/courseId", schemaPath: "#/properties/courseId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                                return false;
                              } else {
                                if (!formats0.test(data3)) {
                                  validate13.errors = [{ instancePath: instancePath + "/courseId", schemaPath: "#/properties/courseId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                                  return false;
                                }
                              }
                            }
                          } else {
                            validate13.errors = [{ instancePath: instancePath + "/courseId", schemaPath: "#/properties/courseId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                            return false;
                          }
                        }
                      }
                      var valid0 = _errs8 === errors;
                    } else {
                      var valid0 = true;
                    }
                    if (valid0) {
                      if (data.contentVersionId !== void 0) {
                        let data4 = data.contentVersionId;
                        const _errs10 = errors;
                        if (errors === _errs10) {
                          if (errors === _errs10) {
                            if (typeof data4 === "string") {
                              if (func2(data4) > 36) {
                                validate13.errors = [{ instancePath: instancePath + "/contentVersionId", schemaPath: "#/properties/contentVersionId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                                return false;
                              } else {
                                if (func2(data4) < 36) {
                                  validate13.errors = [{ instancePath: instancePath + "/contentVersionId", schemaPath: "#/properties/contentVersionId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                                  return false;
                                } else {
                                  if (!formats0.test(data4)) {
                                    validate13.errors = [{ instancePath: instancePath + "/contentVersionId", schemaPath: "#/properties/contentVersionId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                                    return false;
                                  }
                                }
                              }
                            } else {
                              validate13.errors = [{ instancePath: instancePath + "/contentVersionId", schemaPath: "#/properties/contentVersionId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                              return false;
                            }
                          }
                        }
                        var valid0 = _errs10 === errors;
                      } else {
                        var valid0 = true;
                      }
                      if (valid0) {
                        if (data.schemaVersion !== void 0) {
                          let data5 = data.schemaVersion;
                          const _errs12 = errors;
                          if (!(typeof data5 == "number" && isFinite(data5))) {
                            validate13.errors = [{ instancePath: instancePath + "/schemaVersion", schemaPath: "#/properties/schemaVersion/type", keyword: "type", params: { type: "number" }, message: "must be number" }];
                            return false;
                          }
                          if (1 !== data5) {
                            validate13.errors = [{ instancePath: instancePath + "/schemaVersion", schemaPath: "#/properties/schemaVersion/const", keyword: "const", params: { allowedValue: 1 }, message: "must be equal to constant" }];
                            return false;
                          }
                          var valid0 = _errs12 === errors;
                        } else {
                          var valid0 = true;
                        }
                        if (valid0) {
                          if (data.status !== void 0) {
                            let data6 = data.status;
                            const _errs14 = errors;
                            const _errs15 = errors;
                            let valid1 = false;
                            const _errs16 = errors;
                            if (typeof data6 !== "string") {
                              const err0 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                              if (vErrors === null) {
                                vErrors = [err0];
                              } else {
                                vErrors.push(err0);
                              }
                              errors++;
                            }
                            if ("completed" !== data6) {
                              const err1 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/0/const", keyword: "const", params: { allowedValue: "completed" }, message: "must be equal to constant" };
                              if (vErrors === null) {
                                vErrors = [err1];
                              } else {
                                vErrors.push(err1);
                              }
                              errors++;
                            }
                            var _valid0 = _errs16 === errors;
                            valid1 = valid1 || _valid0;
                            if (!valid1) {
                              const _errs18 = errors;
                              if (typeof data6 !== "string") {
                                const err2 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                if (vErrors === null) {
                                  vErrors = [err2];
                                } else {
                                  vErrors.push(err2);
                                }
                                errors++;
                              }
                              if ("ended_early" !== data6) {
                                const err3 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/1/const", keyword: "const", params: { allowedValue: "ended_early" }, message: "must be equal to constant" };
                                if (vErrors === null) {
                                  vErrors = [err3];
                                } else {
                                  vErrors.push(err3);
                                }
                                errors++;
                              }
                              var _valid0 = _errs18 === errors;
                              valid1 = valid1 || _valid0;
                            }
                            if (!valid1) {
                              const err4 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                              if (vErrors === null) {
                                vErrors = [err4];
                              } else {
                                vErrors.push(err4);
                              }
                              errors++;
                              validate13.errors = vErrors;
                              return false;
                            } else {
                              errors = _errs15;
                              if (vErrors !== null) {
                                if (_errs15) {
                                  vErrors.length = _errs15;
                                } else {
                                  vErrors = null;
                                }
                              }
                            }
                            var valid0 = _errs14 === errors;
                          } else {
                            var valid0 = true;
                          }
                          if (valid0) {
                            if (data.startedAt !== void 0) {
                              let data7 = data.startedAt;
                              const _errs20 = errors;
                              if (errors === _errs20) {
                                if (errors === _errs20) {
                                  if (typeof data7 === "string") {
                                    if (func2(data7) > 30) {
                                      validate13.errors = [{ instancePath: instancePath + "/startedAt", schemaPath: "#/properties/startedAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                      return false;
                                    } else {
                                      if (!pattern0.test(data7)) {
                                        validate13.errors = [{ instancePath: instancePath + "/startedAt", schemaPath: "#/properties/startedAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                        return false;
                                      } else {
                                        if (!formats4.validate(data7)) {
                                          validate13.errors = [{ instancePath: instancePath + "/startedAt", schemaPath: "#/properties/startedAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                          return false;
                                        }
                                      }
                                    }
                                  } else {
                                    validate13.errors = [{ instancePath: instancePath + "/startedAt", schemaPath: "#/properties/startedAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                    return false;
                                  }
                                }
                              }
                              var valid0 = _errs20 === errors;
                            } else {
                              var valid0 = true;
                            }
                            if (valid0) {
                              if (data.finishedAt !== void 0) {
                                let data8 = data.finishedAt;
                                const _errs22 = errors;
                                if (errors === _errs22) {
                                  if (errors === _errs22) {
                                    if (typeof data8 === "string") {
                                      if (func2(data8) > 30) {
                                        validate13.errors = [{ instancePath: instancePath + "/finishedAt", schemaPath: "#/properties/finishedAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                        return false;
                                      } else {
                                        if (!pattern0.test(data8)) {
                                          validate13.errors = [{ instancePath: instancePath + "/finishedAt", schemaPath: "#/properties/finishedAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                          return false;
                                        } else {
                                          if (!formats4.validate(data8)) {
                                            validate13.errors = [{ instancePath: instancePath + "/finishedAt", schemaPath: "#/properties/finishedAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                            return false;
                                          }
                                        }
                                      }
                                    } else {
                                      validate13.errors = [{ instancePath: instancePath + "/finishedAt", schemaPath: "#/properties/finishedAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                      return false;
                                    }
                                  }
                                }
                                var valid0 = _errs22 === errors;
                              } else {
                                var valid0 = true;
                              }
                              if (valid0) {
                                if (data.attempts !== void 0) {
                                  let data9 = data.attempts;
                                  const _errs24 = errors;
                                  if (errors === _errs24) {
                                    if (Array.isArray(data9)) {
                                      if (data9.length > 500) {
                                        validate13.errors = [{ instancePath: instancePath + "/attempts", schemaPath: "#/properties/attempts/maxItems", keyword: "maxItems", params: { limit: 500 }, message: "must NOT have more than 500 items" }];
                                        return false;
                                      } else {
                                        var valid2 = true;
                                        const len0 = data9.length;
                                        for (let i0 = 0; i0 < len0; i0++) {
                                          let data10 = data9[i0];
                                          const _errs26 = errors;
                                          if (errors === _errs26) {
                                            if (data10 && typeof data10 == "object" && !Array.isArray(data10)) {
                                              let missing1;
                                              if (data10.exerciseId === void 0 && (missing1 = "exerciseId") || data10.targetId === void 0 && (missing1 = "targetId") || data10.result === void 0 && (missing1 = "result") || data10.evidence === void 0 && (missing1 = "evidence") || data10.createdAt === void 0 && (missing1 = "createdAt") || data10.support === void 0 && (missing1 = "support")) {
                                                validate13.errors = [{ instancePath: instancePath + "/attempts/" + i0, schemaPath: "#/properties/attempts/items/required", keyword: "required", params: { missingProperty: missing1 }, message: "must have required property '" + missing1 + "'" }];
                                                return false;
                                              } else {
                                                const _errs28 = errors;
                                                for (const key1 in data10) {
                                                  if (!(key1 === "exerciseId" || key1 === "targetId" || key1 === "result" || key1 === "evidence" || key1 === "createdAt" || key1 === "support")) {
                                                    validate13.errors = [{ instancePath: instancePath + "/attempts/" + i0, schemaPath: "#/properties/attempts/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key1 }, message: "must NOT have additional properties" }];
                                                    return false;
                                                    break;
                                                  }
                                                }
                                                if (_errs28 === errors) {
                                                  if (data10.exerciseId !== void 0) {
                                                    let data11 = data10.exerciseId;
                                                    const _errs29 = errors;
                                                    if (errors === _errs29) {
                                                      if (errors === _errs29) {
                                                        if (typeof data11 === "string") {
                                                          if (func2(data11) > 36) {
                                                            validate13.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/exerciseId", schemaPath: "#/properties/attempts/items/properties/exerciseId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                                                            return false;
                                                          } else {
                                                            if (func2(data11) < 36) {
                                                              validate13.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/exerciseId", schemaPath: "#/properties/attempts/items/properties/exerciseId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                                                              return false;
                                                            } else {
                                                              if (!formats0.test(data11)) {
                                                                validate13.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/exerciseId", schemaPath: "#/properties/attempts/items/properties/exerciseId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                                                                return false;
                                                              }
                                                            }
                                                          }
                                                        } else {
                                                          validate13.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/exerciseId", schemaPath: "#/properties/attempts/items/properties/exerciseId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                          return false;
                                                        }
                                                      }
                                                    }
                                                    var valid3 = _errs29 === errors;
                                                  } else {
                                                    var valid3 = true;
                                                  }
                                                  if (valid3) {
                                                    if (data10.targetId !== void 0) {
                                                      let data12 = data10.targetId;
                                                      const _errs31 = errors;
                                                      if (errors === _errs31) {
                                                        if (errors === _errs31) {
                                                          if (typeof data12 === "string") {
                                                            if (func2(data12) > 36) {
                                                              validate13.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/targetId", schemaPath: "#/properties/attempts/items/properties/targetId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                                                              return false;
                                                            } else {
                                                              if (func2(data12) < 36) {
                                                                validate13.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/targetId", schemaPath: "#/properties/attempts/items/properties/targetId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                                                                return false;
                                                              } else {
                                                                if (!formats0.test(data12)) {
                                                                  validate13.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/targetId", schemaPath: "#/properties/attempts/items/properties/targetId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                                                                  return false;
                                                                }
                                                              }
                                                            }
                                                          } else {
                                                            validate13.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/targetId", schemaPath: "#/properties/attempts/items/properties/targetId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                            return false;
                                                          }
                                                        }
                                                      }
                                                      var valid3 = _errs31 === errors;
                                                    } else {
                                                      var valid3 = true;
                                                    }
                                                    if (valid3) {
                                                      if (data10.result !== void 0) {
                                                        let data13 = data10.result;
                                                        const _errs33 = errors;
                                                        const _errs34 = errors;
                                                        let valid4 = false;
                                                        const _errs35 = errors;
                                                        if (typeof data13 !== "string") {
                                                          const err5 = { instancePath: instancePath + "/attempts/" + i0 + "/result", schemaPath: "#/properties/attempts/items/properties/result/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                          if (vErrors === null) {
                                                            vErrors = [err5];
                                                          } else {
                                                            vErrors.push(err5);
                                                          }
                                                          errors++;
                                                        }
                                                        if ("correct" !== data13) {
                                                          const err6 = { instancePath: instancePath + "/attempts/" + i0 + "/result", schemaPath: "#/properties/attempts/items/properties/result/anyOf/0/const", keyword: "const", params: { allowedValue: "correct" }, message: "must be equal to constant" };
                                                          if (vErrors === null) {
                                                            vErrors = [err6];
                                                          } else {
                                                            vErrors.push(err6);
                                                          }
                                                          errors++;
                                                        }
                                                        var _valid1 = _errs35 === errors;
                                                        valid4 = valid4 || _valid1;
                                                        if (!valid4) {
                                                          const _errs37 = errors;
                                                          if (typeof data13 !== "string") {
                                                            const err7 = { instancePath: instancePath + "/attempts/" + i0 + "/result", schemaPath: "#/properties/attempts/items/properties/result/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                            if (vErrors === null) {
                                                              vErrors = [err7];
                                                            } else {
                                                              vErrors.push(err7);
                                                            }
                                                            errors++;
                                                          }
                                                          if ("incorrect" !== data13) {
                                                            const err8 = { instancePath: instancePath + "/attempts/" + i0 + "/result", schemaPath: "#/properties/attempts/items/properties/result/anyOf/1/const", keyword: "const", params: { allowedValue: "incorrect" }, message: "must be equal to constant" };
                                                            if (vErrors === null) {
                                                              vErrors = [err8];
                                                            } else {
                                                              vErrors.push(err8);
                                                            }
                                                            errors++;
                                                          }
                                                          var _valid1 = _errs37 === errors;
                                                          valid4 = valid4 || _valid1;
                                                          if (!valid4) {
                                                            const _errs39 = errors;
                                                            if (typeof data13 !== "string") {
                                                              const err9 = { instancePath: instancePath + "/attempts/" + i0 + "/result", schemaPath: "#/properties/attempts/items/properties/result/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                              if (vErrors === null) {
                                                                vErrors = [err9];
                                                              } else {
                                                                vErrors.push(err9);
                                                              }
                                                              errors++;
                                                            }
                                                            if ("skipped" !== data13) {
                                                              const err10 = { instancePath: instancePath + "/attempts/" + i0 + "/result", schemaPath: "#/properties/attempts/items/properties/result/anyOf/2/const", keyword: "const", params: { allowedValue: "skipped" }, message: "must be equal to constant" };
                                                              if (vErrors === null) {
                                                                vErrors = [err10];
                                                              } else {
                                                                vErrors.push(err10);
                                                              }
                                                              errors++;
                                                            }
                                                            var _valid1 = _errs39 === errors;
                                                            valid4 = valid4 || _valid1;
                                                          }
                                                        }
                                                        if (!valid4) {
                                                          const err11 = { instancePath: instancePath + "/attempts/" + i0 + "/result", schemaPath: "#/properties/attempts/items/properties/result/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                                          if (vErrors === null) {
                                                            vErrors = [err11];
                                                          } else {
                                                            vErrors.push(err11);
                                                          }
                                                          errors++;
                                                          validate13.errors = vErrors;
                                                          return false;
                                                        } else {
                                                          errors = _errs34;
                                                          if (vErrors !== null) {
                                                            if (_errs34) {
                                                              vErrors.length = _errs34;
                                                            } else {
                                                              vErrors = null;
                                                            }
                                                          }
                                                        }
                                                        var valid3 = _errs33 === errors;
                                                      } else {
                                                        var valid3 = true;
                                                      }
                                                      if (valid3) {
                                                        if (data10.evidence !== void 0) {
                                                          let data14 = data10.evidence;
                                                          const _errs41 = errors;
                                                          const _errs42 = errors;
                                                          let valid5 = false;
                                                          const _errs43 = errors;
                                                          if (typeof data14 !== "string") {
                                                            const err12 = { instancePath: instancePath + "/attempts/" + i0 + "/evidence", schemaPath: "#/properties/attempts/items/properties/evidence/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                            if (vErrors === null) {
                                                              vErrors = [err12];
                                                            } else {
                                                              vErrors.push(err12);
                                                            }
                                                            errors++;
                                                          }
                                                          if ("independent" !== data14) {
                                                            const err13 = { instancePath: instancePath + "/attempts/" + i0 + "/evidence", schemaPath: "#/properties/attempts/items/properties/evidence/anyOf/0/const", keyword: "const", params: { allowedValue: "independent" }, message: "must be equal to constant" };
                                                            if (vErrors === null) {
                                                              vErrors = [err13];
                                                            } else {
                                                              vErrors.push(err13);
                                                            }
                                                            errors++;
                                                          }
                                                          var _valid2 = _errs43 === errors;
                                                          valid5 = valid5 || _valid2;
                                                          if (!valid5) {
                                                            const _errs45 = errors;
                                                            if (typeof data14 !== "string") {
                                                              const err14 = { instancePath: instancePath + "/attempts/" + i0 + "/evidence", schemaPath: "#/properties/attempts/items/properties/evidence/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                              if (vErrors === null) {
                                                                vErrors = [err14];
                                                              } else {
                                                                vErrors.push(err14);
                                                              }
                                                              errors++;
                                                            }
                                                            if ("supported" !== data14) {
                                                              const err15 = { instancePath: instancePath + "/attempts/" + i0 + "/evidence", schemaPath: "#/properties/attempts/items/properties/evidence/anyOf/1/const", keyword: "const", params: { allowedValue: "supported" }, message: "must be equal to constant" };
                                                              if (vErrors === null) {
                                                                vErrors = [err15];
                                                              } else {
                                                                vErrors.push(err15);
                                                              }
                                                              errors++;
                                                            }
                                                            var _valid2 = _errs45 === errors;
                                                            valid5 = valid5 || _valid2;
                                                            if (!valid5) {
                                                              const _errs47 = errors;
                                                              if (typeof data14 !== "string") {
                                                                const err16 = { instancePath: instancePath + "/attempts/" + i0 + "/evidence", schemaPath: "#/properties/attempts/items/properties/evidence/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                if (vErrors === null) {
                                                                  vErrors = [err16];
                                                                } else {
                                                                  vErrors.push(err16);
                                                                }
                                                                errors++;
                                                              }
                                                              if ("retry" !== data14) {
                                                                const err17 = { instancePath: instancePath + "/attempts/" + i0 + "/evidence", schemaPath: "#/properties/attempts/items/properties/evidence/anyOf/2/const", keyword: "const", params: { allowedValue: "retry" }, message: "must be equal to constant" };
                                                                if (vErrors === null) {
                                                                  vErrors = [err17];
                                                                } else {
                                                                  vErrors.push(err17);
                                                                }
                                                                errors++;
                                                              }
                                                              var _valid2 = _errs47 === errors;
                                                              valid5 = valid5 || _valid2;
                                                              if (!valid5) {
                                                                const _errs49 = errors;
                                                                if (typeof data14 !== "string") {
                                                                  const err18 = { instancePath: instancePath + "/attempts/" + i0 + "/evidence", schemaPath: "#/properties/attempts/items/properties/evidence/anyOf/3/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                  if (vErrors === null) {
                                                                    vErrors = [err18];
                                                                  } else {
                                                                    vErrors.push(err18);
                                                                  }
                                                                  errors++;
                                                                }
                                                                if ("skipped" !== data14) {
                                                                  const err19 = { instancePath: instancePath + "/attempts/" + i0 + "/evidence", schemaPath: "#/properties/attempts/items/properties/evidence/anyOf/3/const", keyword: "const", params: { allowedValue: "skipped" }, message: "must be equal to constant" };
                                                                  if (vErrors === null) {
                                                                    vErrors = [err19];
                                                                  } else {
                                                                    vErrors.push(err19);
                                                                  }
                                                                  errors++;
                                                                }
                                                                var _valid2 = _errs49 === errors;
                                                                valid5 = valid5 || _valid2;
                                                              }
                                                            }
                                                          }
                                                          if (!valid5) {
                                                            const err20 = { instancePath: instancePath + "/attempts/" + i0 + "/evidence", schemaPath: "#/properties/attempts/items/properties/evidence/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                                            if (vErrors === null) {
                                                              vErrors = [err20];
                                                            } else {
                                                              vErrors.push(err20);
                                                            }
                                                            errors++;
                                                            validate13.errors = vErrors;
                                                            return false;
                                                          } else {
                                                            errors = _errs42;
                                                            if (vErrors !== null) {
                                                              if (_errs42) {
                                                                vErrors.length = _errs42;
                                                              } else {
                                                                vErrors = null;
                                                              }
                                                            }
                                                          }
                                                          var valid3 = _errs41 === errors;
                                                        } else {
                                                          var valid3 = true;
                                                        }
                                                        if (valid3) {
                                                          if (data10.createdAt !== void 0) {
                                                            let data15 = data10.createdAt;
                                                            const _errs51 = errors;
                                                            if (errors === _errs51) {
                                                              if (errors === _errs51) {
                                                                if (typeof data15 === "string") {
                                                                  if (func2(data15) > 30) {
                                                                    validate13.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/createdAt", schemaPath: "#/properties/attempts/items/properties/createdAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                                                    return false;
                                                                  } else {
                                                                    if (!pattern0.test(data15)) {
                                                                      validate13.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/createdAt", schemaPath: "#/properties/attempts/items/properties/createdAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                                                      return false;
                                                                    } else {
                                                                      if (!formats4.validate(data15)) {
                                                                        validate13.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/createdAt", schemaPath: "#/properties/attempts/items/properties/createdAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                                                        return false;
                                                                      }
                                                                    }
                                                                  }
                                                                } else {
                                                                  validate13.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/createdAt", schemaPath: "#/properties/attempts/items/properties/createdAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                  return false;
                                                                }
                                                              }
                                                            }
                                                            var valid3 = _errs51 === errors;
                                                          } else {
                                                            var valid3 = true;
                                                          }
                                                          if (valid3) {
                                                            if (data10.support !== void 0) {
                                                              let data16 = data10.support;
                                                              const _errs53 = errors;
                                                              if (errors === _errs53) {
                                                                if (Array.isArray(data16)) {
                                                                  var valid6 = true;
                                                                  const len1 = data16.length;
                                                                  for (let i1 = 0; i1 < len1; i1++) {
                                                                    let data17 = data16[i1];
                                                                    const _errs55 = errors;
                                                                    const _errs56 = errors;
                                                                    let valid7 = false;
                                                                    const _errs57 = errors;
                                                                    if (typeof data17 !== "string") {
                                                                      const err21 = { instancePath: instancePath + "/attempts/" + i0 + "/support/" + i1, schemaPath: "#/properties/attempts/items/properties/support/items/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                      if (vErrors === null) {
                                                                        vErrors = [err21];
                                                                      } else {
                                                                        vErrors.push(err21);
                                                                      }
                                                                      errors++;
                                                                    }
                                                                    if ("hint" !== data17) {
                                                                      const err22 = { instancePath: instancePath + "/attempts/" + i0 + "/support/" + i1, schemaPath: "#/properties/attempts/items/properties/support/items/anyOf/0/const", keyword: "const", params: { allowedValue: "hint" }, message: "must be equal to constant" };
                                                                      if (vErrors === null) {
                                                                        vErrors = [err22];
                                                                      } else {
                                                                        vErrors.push(err22);
                                                                      }
                                                                      errors++;
                                                                    }
                                                                    var _valid3 = _errs57 === errors;
                                                                    valid7 = valid7 || _valid3;
                                                                    if (!valid7) {
                                                                      const _errs59 = errors;
                                                                      if (typeof data17 !== "string") {
                                                                        const err23 = { instancePath: instancePath + "/attempts/" + i0 + "/support/" + i1, schemaPath: "#/properties/attempts/items/properties/support/items/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                        if (vErrors === null) {
                                                                          vErrors = [err23];
                                                                        } else {
                                                                          vErrors.push(err23);
                                                                        }
                                                                        errors++;
                                                                      }
                                                                      if ("adultHelp" !== data17) {
                                                                        const err24 = { instancePath: instancePath + "/attempts/" + i0 + "/support/" + i1, schemaPath: "#/properties/attempts/items/properties/support/items/anyOf/1/const", keyword: "const", params: { allowedValue: "adultHelp" }, message: "must be equal to constant" };
                                                                        if (vErrors === null) {
                                                                          vErrors = [err24];
                                                                        } else {
                                                                          vErrors.push(err24);
                                                                        }
                                                                        errors++;
                                                                      }
                                                                      var _valid3 = _errs59 === errors;
                                                                      valid7 = valid7 || _valid3;
                                                                      if (!valid7) {
                                                                        const _errs61 = errors;
                                                                        if (typeof data17 !== "string") {
                                                                          const err25 = { instancePath: instancePath + "/attempts/" + i0 + "/support/" + i1, schemaPath: "#/properties/attempts/items/properties/support/items/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                          if (vErrors === null) {
                                                                            vErrors = [err25];
                                                                          } else {
                                                                            vErrors.push(err25);
                                                                          }
                                                                          errors++;
                                                                        }
                                                                        if ("replay" !== data17) {
                                                                          const err26 = { instancePath: instancePath + "/attempts/" + i0 + "/support/" + i1, schemaPath: "#/properties/attempts/items/properties/support/items/anyOf/2/const", keyword: "const", params: { allowedValue: "replay" }, message: "must be equal to constant" };
                                                                          if (vErrors === null) {
                                                                            vErrors = [err26];
                                                                          } else {
                                                                            vErrors.push(err26);
                                                                          }
                                                                          errors++;
                                                                        }
                                                                        var _valid3 = _errs61 === errors;
                                                                        valid7 = valid7 || _valid3;
                                                                      }
                                                                    }
                                                                    if (!valid7) {
                                                                      const err27 = { instancePath: instancePath + "/attempts/" + i0 + "/support/" + i1, schemaPath: "#/properties/attempts/items/properties/support/items/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                                                      if (vErrors === null) {
                                                                        vErrors = [err27];
                                                                      } else {
                                                                        vErrors.push(err27);
                                                                      }
                                                                      errors++;
                                                                      validate13.errors = vErrors;
                                                                      return false;
                                                                    } else {
                                                                      errors = _errs56;
                                                                      if (vErrors !== null) {
                                                                        if (_errs56) {
                                                                          vErrors.length = _errs56;
                                                                        } else {
                                                                          vErrors = null;
                                                                        }
                                                                      }
                                                                    }
                                                                    var valid6 = _errs55 === errors;
                                                                    if (!valid6) {
                                                                      break;
                                                                    }
                                                                  }
                                                                } else {
                                                                  validate13.errors = [{ instancePath: instancePath + "/attempts/" + i0 + "/support", schemaPath: "#/properties/attempts/items/properties/support/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                                                                  return false;
                                                                }
                                                              }
                                                              var valid3 = _errs53 === errors;
                                                            } else {
                                                              var valid3 = true;
                                                            }
                                                          }
                                                        }
                                                      }
                                                    }
                                                  }
                                                }
                                              }
                                            } else {
                                              validate13.errors = [{ instancePath: instancePath + "/attempts/" + i0, schemaPath: "#/properties/attempts/items/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                                              return false;
                                            }
                                          }
                                          var valid2 = _errs26 === errors;
                                          if (!valid2) {
                                            break;
                                          }
                                        }
                                      }
                                    } else {
                                      validate13.errors = [{ instancePath: instancePath + "/attempts", schemaPath: "#/properties/attempts/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                                      return false;
                                    }
                                  }
                                  var valid0 = _errs24 === errors;
                                } else {
                                  var valid0 = true;
                                }
                                if (valid0) {
                                  if (data.wordEvidence !== void 0) {
                                    let data18 = data.wordEvidence;
                                    const _errs63 = errors;
                                    if (errors === _errs63) {
                                      if (Array.isArray(data18)) {
                                        if (data18.length > 100) {
                                          validate13.errors = [{ instancePath: instancePath + "/wordEvidence", schemaPath: "#/properties/wordEvidence/maxItems", keyword: "maxItems", params: { limit: 100 }, message: "must NOT have more than 100 items" }];
                                          return false;
                                        } else {
                                          var valid8 = true;
                                          const len2 = data18.length;
                                          for (let i2 = 0; i2 < len2; i2++) {
                                            let data19 = data18[i2];
                                            const _errs65 = errors;
                                            if (errors === _errs65) {
                                              if (data19 && typeof data19 == "object" && !Array.isArray(data19)) {
                                                let missing2;
                                                if (data19.wordKey === void 0 && (missing2 = "wordKey") || data19.word === void 0 && (missing2 = "word") || data19.status === void 0 && (missing2 = "status") || data19.firstSeenAt === void 0 && (missing2 = "firstSeenAt") || data19.lastSeenAt === void 0 && (missing2 = "lastSeenAt") || data19.independentCount === void 0 && (missing2 = "independentCount") || data19.supportedCount === void 0 && (missing2 = "supportedCount")) {
                                                  validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2, schemaPath: "#/properties/wordEvidence/items/required", keyword: "required", params: { missingProperty: missing2 }, message: "must have required property '" + missing2 + "'" }];
                                                  return false;
                                                } else {
                                                  const _errs67 = errors;
                                                  for (const key2 in data19) {
                                                    if (!func7.call(schema14.properties.wordEvidence.items.properties, key2)) {
                                                      validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2, schemaPath: "#/properties/wordEvidence/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key2 }, message: "must NOT have additional properties" }];
                                                      return false;
                                                      break;
                                                    }
                                                  }
                                                  if (_errs67 === errors) {
                                                    if (data19.previousEvidenceId !== void 0) {
                                                      let data20 = data19.previousEvidenceId;
                                                      const _errs68 = errors;
                                                      if (errors === _errs68) {
                                                        if (errors === _errs68) {
                                                          if (typeof data20 === "string") {
                                                            if (func2(data20) > 36) {
                                                              validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/previousEvidenceId", schemaPath: "#/properties/wordEvidence/items/properties/previousEvidenceId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                                                              return false;
                                                            } else {
                                                              if (func2(data20) < 36) {
                                                                validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/previousEvidenceId", schemaPath: "#/properties/wordEvidence/items/properties/previousEvidenceId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                                                                return false;
                                                              } else {
                                                                if (!formats0.test(data20)) {
                                                                  validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/previousEvidenceId", schemaPath: "#/properties/wordEvidence/items/properties/previousEvidenceId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                                                                  return false;
                                                                }
                                                              }
                                                            }
                                                          } else {
                                                            validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/previousEvidenceId", schemaPath: "#/properties/wordEvidence/items/properties/previousEvidenceId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                            return false;
                                                          }
                                                        }
                                                      }
                                                      var valid9 = _errs68 === errors;
                                                    } else {
                                                      var valid9 = true;
                                                    }
                                                    if (valid9) {
                                                      if (data19.questions !== void 0) {
                                                        let data21 = data19.questions;
                                                        const _errs70 = errors;
                                                        if (errors === _errs70) {
                                                          if (Array.isArray(data21)) {
                                                            if (data21.length > 500) {
                                                              validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/questions", schemaPath: "#/properties/wordEvidence/items/properties/questions/maxItems", keyword: "maxItems", params: { limit: 500 }, message: "must NOT have more than 500 items" }];
                                                              return false;
                                                            } else {
                                                              var valid10 = true;
                                                              const len3 = data21.length;
                                                              for (let i3 = 0; i3 < len3; i3++) {
                                                                let data22 = data21[i3];
                                                                const _errs72 = errors;
                                                                if (errors === _errs72) {
                                                                  if (data22 && typeof data22 == "object" && !Array.isArray(data22)) {
                                                                    let missing3;
                                                                    if (data22.attemptIndex === void 0 && (missing3 = "attemptIndex") || data22.type === void 0 && (missing3 = "type") || data22.prompt === void 0 && (missing3 = "prompt")) {
                                                                      validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3, schemaPath: "#/properties/wordEvidence/items/properties/questions/items/required", keyword: "required", params: { missingProperty: missing3 }, message: "must have required property '" + missing3 + "'" }];
                                                                      return false;
                                                                    } else {
                                                                      const _errs74 = errors;
                                                                      for (const key3 in data22) {
                                                                        if (!(key3 === "attemptIndex" || key3 === "type" || key3 === "prompt")) {
                                                                          validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3, schemaPath: "#/properties/wordEvidence/items/properties/questions/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key3 }, message: "must NOT have additional properties" }];
                                                                          return false;
                                                                          break;
                                                                        }
                                                                      }
                                                                      if (_errs74 === errors) {
                                                                        if (data22.attemptIndex !== void 0) {
                                                                          let data23 = data22.attemptIndex;
                                                                          const _errs75 = errors;
                                                                          if (!(typeof data23 == "number" && (!(data23 % 1) && !isNaN(data23)) && isFinite(data23))) {
                                                                            validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/attemptIndex", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/attemptIndex/type", keyword: "type", params: { type: "integer" }, message: "must be integer" }];
                                                                            return false;
                                                                          }
                                                                          if (errors === _errs75) {
                                                                            if (typeof data23 == "number" && isFinite(data23)) {
                                                                              if (data23 > 499 || isNaN(data23)) {
                                                                                validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/attemptIndex", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/attemptIndex/maximum", keyword: "maximum", params: { comparison: "<=", limit: 499 }, message: "must be <= 499" }];
                                                                                return false;
                                                                              } else {
                                                                                if (data23 < 0 || isNaN(data23)) {
                                                                                  validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/attemptIndex", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/attemptIndex/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" }];
                                                                                  return false;
                                                                                }
                                                                              }
                                                                            }
                                                                          }
                                                                          var valid11 = _errs75 === errors;
                                                                        } else {
                                                                          var valid11 = true;
                                                                        }
                                                                        if (valid11) {
                                                                          if (data22.type !== void 0) {
                                                                            let data24 = data22.type;
                                                                            const _errs77 = errors;
                                                                            const _errs78 = errors;
                                                                            let valid12 = false;
                                                                            const _errs79 = errors;
                                                                            if (typeof data24 !== "string") {
                                                                              const err28 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/type", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/type/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                              if (vErrors === null) {
                                                                                vErrors = [err28];
                                                                              } else {
                                                                                vErrors.push(err28);
                                                                              }
                                                                              errors++;
                                                                            }
                                                                            if ("choice" !== data24) {
                                                                              const err29 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/type", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/type/anyOf/0/const", keyword: "const", params: { allowedValue: "choice" }, message: "must be equal to constant" };
                                                                              if (vErrors === null) {
                                                                                vErrors = [err29];
                                                                              } else {
                                                                                vErrors.push(err29);
                                                                              }
                                                                              errors++;
                                                                            }
                                                                            var _valid4 = _errs79 === errors;
                                                                            valid12 = valid12 || _valid4;
                                                                            if (!valid12) {
                                                                              const _errs81 = errors;
                                                                              if (typeof data24 !== "string") {
                                                                                const err30 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/type", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/type/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                                if (vErrors === null) {
                                                                                  vErrors = [err30];
                                                                                } else {
                                                                                  vErrors.push(err30);
                                                                                }
                                                                                errors++;
                                                                              }
                                                                              if ("match" !== data24) {
                                                                                const err31 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/type", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/type/anyOf/1/const", keyword: "const", params: { allowedValue: "match" }, message: "must be equal to constant" };
                                                                                if (vErrors === null) {
                                                                                  vErrors = [err31];
                                                                                } else {
                                                                                  vErrors.push(err31);
                                                                                }
                                                                                errors++;
                                                                              }
                                                                              var _valid4 = _errs81 === errors;
                                                                              valid12 = valid12 || _valid4;
                                                                              if (!valid12) {
                                                                                const _errs83 = errors;
                                                                                if (typeof data24 !== "string") {
                                                                                  const err32 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/type", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/type/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                                  if (vErrors === null) {
                                                                                    vErrors = [err32];
                                                                                  } else {
                                                                                    vErrors.push(err32);
                                                                                  }
                                                                                  errors++;
                                                                                }
                                                                                if ("cloze" !== data24) {
                                                                                  const err33 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/type", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/type/anyOf/2/const", keyword: "const", params: { allowedValue: "cloze" }, message: "must be equal to constant" };
                                                                                  if (vErrors === null) {
                                                                                    vErrors = [err33];
                                                                                  } else {
                                                                                    vErrors.push(err33);
                                                                                  }
                                                                                  errors++;
                                                                                }
                                                                                var _valid4 = _errs83 === errors;
                                                                                valid12 = valid12 || _valid4;
                                                                              }
                                                                            }
                                                                            if (!valid12) {
                                                                              const err34 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/type", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/type/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                                                              if (vErrors === null) {
                                                                                vErrors = [err34];
                                                                              } else {
                                                                                vErrors.push(err34);
                                                                              }
                                                                              errors++;
                                                                              validate13.errors = vErrors;
                                                                              return false;
                                                                            } else {
                                                                              errors = _errs78;
                                                                              if (vErrors !== null) {
                                                                                if (_errs78) {
                                                                                  vErrors.length = _errs78;
                                                                                } else {
                                                                                  vErrors = null;
                                                                                }
                                                                              }
                                                                            }
                                                                            var valid11 = _errs77 === errors;
                                                                          } else {
                                                                            var valid11 = true;
                                                                          }
                                                                          if (valid11) {
                                                                            if (data22.prompt !== void 0) {
                                                                              let data25 = data22.prompt;
                                                                              const _errs85 = errors;
                                                                              if (errors === _errs85) {
                                                                                if (typeof data25 === "string") {
                                                                                  if (func2(data25) > 1e3) {
                                                                                    validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/prompt", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/prompt/maxLength", keyword: "maxLength", params: { limit: 1e3 }, message: "must NOT have more than 1000 characters" }];
                                                                                    return false;
                                                                                  } else {
                                                                                    if (func2(data25) < 1) {
                                                                                      validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/prompt", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/prompt/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                                                                      return false;
                                                                                    }
                                                                                  }
                                                                                } else {
                                                                                  validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3 + "/prompt", schemaPath: "#/properties/wordEvidence/items/properties/questions/items/properties/prompt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                                  return false;
                                                                                }
                                                                              }
                                                                              var valid11 = _errs85 === errors;
                                                                            } else {
                                                                              var valid11 = true;
                                                                            }
                                                                          }
                                                                        }
                                                                      }
                                                                    }
                                                                  } else {
                                                                    validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/questions/" + i3, schemaPath: "#/properties/wordEvidence/items/properties/questions/items/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                                                                    return false;
                                                                  }
                                                                }
                                                                var valid10 = _errs72 === errors;
                                                                if (!valid10) {
                                                                  break;
                                                                }
                                                              }
                                                            }
                                                          } else {
                                                            validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/questions", schemaPath: "#/properties/wordEvidence/items/properties/questions/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                                                            return false;
                                                          }
                                                        }
                                                        var valid9 = _errs70 === errors;
                                                      } else {
                                                        var valid9 = true;
                                                      }
                                                      if (valid9) {
                                                        if (data19.wordKey !== void 0) {
                                                          let data26 = data19.wordKey;
                                                          const _errs87 = errors;
                                                          if (errors === _errs87) {
                                                            if (typeof data26 === "string") {
                                                              if (func2(data26) > 400) {
                                                                validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/wordKey", schemaPath: "#/properties/wordEvidence/items/properties/wordKey/maxLength", keyword: "maxLength", params: { limit: 400 }, message: "must NOT have more than 400 characters" }];
                                                                return false;
                                                              } else {
                                                                if (func2(data26) < 1) {
                                                                  validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/wordKey", schemaPath: "#/properties/wordEvidence/items/properties/wordKey/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                                                  return false;
                                                                }
                                                              }
                                                            } else {
                                                              validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/wordKey", schemaPath: "#/properties/wordEvidence/items/properties/wordKey/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                              return false;
                                                            }
                                                          }
                                                          var valid9 = _errs87 === errors;
                                                        } else {
                                                          var valid9 = true;
                                                        }
                                                        if (valid9) {
                                                          if (data19.word !== void 0) {
                                                            let data27 = data19.word;
                                                            const _errs89 = errors;
                                                            if (errors === _errs89) {
                                                              if (typeof data27 === "string") {
                                                                if (func2(data27) > 80) {
                                                                  validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/word", schemaPath: "#/properties/wordEvidence/items/properties/word/maxLength", keyword: "maxLength", params: { limit: 80 }, message: "must NOT have more than 80 characters" }];
                                                                  return false;
                                                                } else {
                                                                  if (func2(data27) < 1) {
                                                                    validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/word", schemaPath: "#/properties/wordEvidence/items/properties/word/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                                                    return false;
                                                                  }
                                                                }
                                                              } else {
                                                                validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/word", schemaPath: "#/properties/wordEvidence/items/properties/word/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                return false;
                                                              }
                                                            }
                                                            var valid9 = _errs89 === errors;
                                                          } else {
                                                            var valid9 = true;
                                                          }
                                                          if (valid9) {
                                                            if (data19.status !== void 0) {
                                                              let data28 = data19.status;
                                                              const _errs91 = errors;
                                                              const _errs92 = errors;
                                                              let valid13 = false;
                                                              const _errs93 = errors;
                                                              if (typeof data28 !== "string") {
                                                                const err35 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                if (vErrors === null) {
                                                                  vErrors = [err35];
                                                                } else {
                                                                  vErrors.push(err35);
                                                                }
                                                                errors++;
                                                              }
                                                              if ("unpracticed" !== data28) {
                                                                const err36 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf/0/const", keyword: "const", params: { allowedValue: "unpracticed" }, message: "must be equal to constant" };
                                                                if (vErrors === null) {
                                                                  vErrors = [err36];
                                                                } else {
                                                                  vErrors.push(err36);
                                                                }
                                                                errors++;
                                                              }
                                                              var _valid5 = _errs93 === errors;
                                                              valid13 = valid13 || _valid5;
                                                              if (!valid13) {
                                                                const _errs95 = errors;
                                                                if (typeof data28 !== "string") {
                                                                  const err37 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                  if (vErrors === null) {
                                                                    vErrors = [err37];
                                                                  } else {
                                                                    vErrors.push(err37);
                                                                  }
                                                                  errors++;
                                                                }
                                                                if ("needs_retry" !== data28) {
                                                                  const err38 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf/1/const", keyword: "const", params: { allowedValue: "needs_retry" }, message: "must be equal to constant" };
                                                                  if (vErrors === null) {
                                                                    vErrors = [err38];
                                                                  } else {
                                                                    vErrors.push(err38);
                                                                  }
                                                                  errors++;
                                                                }
                                                                var _valid5 = _errs95 === errors;
                                                                valid13 = valid13 || _valid5;
                                                                if (!valid13) {
                                                                  const _errs97 = errors;
                                                                  if (typeof data28 !== "string") {
                                                                    const err39 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                    if (vErrors === null) {
                                                                      vErrors = [err39];
                                                                    } else {
                                                                      vErrors.push(err39);
                                                                    }
                                                                    errors++;
                                                                  }
                                                                  if ("skipped" !== data28) {
                                                                    const err40 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf/2/const", keyword: "const", params: { allowedValue: "skipped" }, message: "must be equal to constant" };
                                                                    if (vErrors === null) {
                                                                      vErrors = [err40];
                                                                    } else {
                                                                      vErrors.push(err40);
                                                                    }
                                                                    errors++;
                                                                  }
                                                                  var _valid5 = _errs97 === errors;
                                                                  valid13 = valid13 || _valid5;
                                                                  if (!valid13) {
                                                                    const _errs99 = errors;
                                                                    if (typeof data28 !== "string") {
                                                                      const err41 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf/3/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                      if (vErrors === null) {
                                                                        vErrors = [err41];
                                                                      } else {
                                                                        vErrors.push(err41);
                                                                      }
                                                                      errors++;
                                                                    }
                                                                    if ("independent" !== data28) {
                                                                      const err42 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf/3/const", keyword: "const", params: { allowedValue: "independent" }, message: "must be equal to constant" };
                                                                      if (vErrors === null) {
                                                                        vErrors = [err42];
                                                                      } else {
                                                                        vErrors.push(err42);
                                                                      }
                                                                      errors++;
                                                                    }
                                                                    var _valid5 = _errs99 === errors;
                                                                    valid13 = valid13 || _valid5;
                                                                    if (!valid13) {
                                                                      const _errs101 = errors;
                                                                      if (typeof data28 !== "string") {
                                                                        const err43 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf/4/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                        if (vErrors === null) {
                                                                          vErrors = [err43];
                                                                        } else {
                                                                          vErrors.push(err43);
                                                                        }
                                                                        errors++;
                                                                      }
                                                                      if ("supported" !== data28) {
                                                                        const err44 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf/4/const", keyword: "const", params: { allowedValue: "supported" }, message: "must be equal to constant" };
                                                                        if (vErrors === null) {
                                                                          vErrors = [err44];
                                                                        } else {
                                                                          vErrors.push(err44);
                                                                        }
                                                                        errors++;
                                                                      }
                                                                      var _valid5 = _errs101 === errors;
                                                                      valid13 = valid13 || _valid5;
                                                                      if (!valid13) {
                                                                        const _errs103 = errors;
                                                                        if (typeof data28 !== "string") {
                                                                          const err45 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf/5/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                                                          if (vErrors === null) {
                                                                            vErrors = [err45];
                                                                          } else {
                                                                            vErrors.push(err45);
                                                                          }
                                                                          errors++;
                                                                        }
                                                                        if ("retry" !== data28) {
                                                                          const err46 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf/5/const", keyword: "const", params: { allowedValue: "retry" }, message: "must be equal to constant" };
                                                                          if (vErrors === null) {
                                                                            vErrors = [err46];
                                                                          } else {
                                                                            vErrors.push(err46);
                                                                          }
                                                                          errors++;
                                                                        }
                                                                        var _valid5 = _errs103 === errors;
                                                                        valid13 = valid13 || _valid5;
                                                                      }
                                                                    }
                                                                  }
                                                                }
                                                              }
                                                              if (!valid13) {
                                                                const err47 = { instancePath: instancePath + "/wordEvidence/" + i2 + "/status", schemaPath: "#/properties/wordEvidence/items/properties/status/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                                                if (vErrors === null) {
                                                                  vErrors = [err47];
                                                                } else {
                                                                  vErrors.push(err47);
                                                                }
                                                                errors++;
                                                                validate13.errors = vErrors;
                                                                return false;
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
                                                              var valid9 = _errs91 === errors;
                                                            } else {
                                                              var valid9 = true;
                                                            }
                                                            if (valid9) {
                                                              if (data19.firstSeenAt !== void 0) {
                                                                let data29 = data19.firstSeenAt;
                                                                const _errs105 = errors;
                                                                if (errors === _errs105) {
                                                                  if (errors === _errs105) {
                                                                    if (typeof data29 === "string") {
                                                                      if (func2(data29) > 30) {
                                                                        validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/firstSeenAt", schemaPath: "#/properties/wordEvidence/items/properties/firstSeenAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                                                        return false;
                                                                      } else {
                                                                        if (!pattern0.test(data29)) {
                                                                          validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/firstSeenAt", schemaPath: "#/properties/wordEvidence/items/properties/firstSeenAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                                                          return false;
                                                                        } else {
                                                                          if (!formats4.validate(data29)) {
                                                                            validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/firstSeenAt", schemaPath: "#/properties/wordEvidence/items/properties/firstSeenAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                                                            return false;
                                                                          }
                                                                        }
                                                                      }
                                                                    } else {
                                                                      validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/firstSeenAt", schemaPath: "#/properties/wordEvidence/items/properties/firstSeenAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                      return false;
                                                                    }
                                                                  }
                                                                }
                                                                var valid9 = _errs105 === errors;
                                                              } else {
                                                                var valid9 = true;
                                                              }
                                                              if (valid9) {
                                                                if (data19.lastSeenAt !== void 0) {
                                                                  let data30 = data19.lastSeenAt;
                                                                  const _errs107 = errors;
                                                                  if (errors === _errs107) {
                                                                    if (errors === _errs107) {
                                                                      if (typeof data30 === "string") {
                                                                        if (func2(data30) > 30) {
                                                                          validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/lastSeenAt", schemaPath: "#/properties/wordEvidence/items/properties/lastSeenAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                                                          return false;
                                                                        } else {
                                                                          if (!pattern0.test(data30)) {
                                                                            validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/lastSeenAt", schemaPath: "#/properties/wordEvidence/items/properties/lastSeenAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                                                            return false;
                                                                          } else {
                                                                            if (!formats4.validate(data30)) {
                                                                              validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/lastSeenAt", schemaPath: "#/properties/wordEvidence/items/properties/lastSeenAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                                                              return false;
                                                                            }
                                                                          }
                                                                        }
                                                                      } else {
                                                                        validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/lastSeenAt", schemaPath: "#/properties/wordEvidence/items/properties/lastSeenAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                        return false;
                                                                      }
                                                                    }
                                                                  }
                                                                  var valid9 = _errs107 === errors;
                                                                } else {
                                                                  var valid9 = true;
                                                                }
                                                                if (valid9) {
                                                                  if (data19.independentCount !== void 0) {
                                                                    let data31 = data19.independentCount;
                                                                    const _errs109 = errors;
                                                                    if (!(typeof data31 == "number" && (!(data31 % 1) && !isNaN(data31)) && isFinite(data31))) {
                                                                      validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/independentCount", schemaPath: "#/properties/wordEvidence/items/properties/independentCount/type", keyword: "type", params: { type: "integer" }, message: "must be integer" }];
                                                                      return false;
                                                                    }
                                                                    if (errors === _errs109) {
                                                                      if (typeof data31 == "number" && isFinite(data31)) {
                                                                        if (data31 < 0 || isNaN(data31)) {
                                                                          validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/independentCount", schemaPath: "#/properties/wordEvidence/items/properties/independentCount/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" }];
                                                                          return false;
                                                                        }
                                                                      }
                                                                    }
                                                                    var valid9 = _errs109 === errors;
                                                                  } else {
                                                                    var valid9 = true;
                                                                  }
                                                                  if (valid9) {
                                                                    if (data19.supportedCount !== void 0) {
                                                                      let data32 = data19.supportedCount;
                                                                      const _errs111 = errors;
                                                                      if (!(typeof data32 == "number" && (!(data32 % 1) && !isNaN(data32)) && isFinite(data32))) {
                                                                        validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/supportedCount", schemaPath: "#/properties/wordEvidence/items/properties/supportedCount/type", keyword: "type", params: { type: "integer" }, message: "must be integer" }];
                                                                        return false;
                                                                      }
                                                                      if (errors === _errs111) {
                                                                        if (typeof data32 == "number" && isFinite(data32)) {
                                                                          if (data32 < 0 || isNaN(data32)) {
                                                                            validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2 + "/supportedCount", schemaPath: "#/properties/wordEvidence/items/properties/supportedCount/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" }];
                                                                            return false;
                                                                          }
                                                                        }
                                                                      }
                                                                      var valid9 = _errs111 === errors;
                                                                    } else {
                                                                      var valid9 = true;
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
                                                validate13.errors = [{ instancePath: instancePath + "/wordEvidence/" + i2, schemaPath: "#/properties/wordEvidence/items/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                                                return false;
                                              }
                                            }
                                            var valid8 = _errs65 === errors;
                                            if (!valid8) {
                                              break;
                                            }
                                          }
                                        }
                                      } else {
                                        validate13.errors = [{ instancePath: instancePath + "/wordEvidence", schemaPath: "#/properties/wordEvidence/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                                        return false;
                                      }
                                    }
                                    var valid0 = _errs63 === errors;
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
    exports.ReviewItem = validate14;
    var schema15 = { "type": "object", "required": ["id", "familyId", "childId", "sourceRecordId", "wordKey", "word", "dueAt", "status", "completedAt"], "properties": { "id": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "familyId": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "childId": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "sourceRecordId": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "wordKey": { "type": "string", "minLength": 1, "maxLength": 400 }, "word": { "type": "string", "minLength": 1, "maxLength": 80 }, "dueAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, "status": { "anyOf": [{ "type": "string", "const": "due" }, { "type": "string", "const": "completed" }, { "type": "string", "const": "skipped" }] }, "completedAt": { "anyOf": [{ "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, { "type": "null" }] } }, "additionalProperties": false };
    function validate14(data, { instancePath = "", parentData, parentDataProperty, rootData = data } = {}) {
      let vErrors = null;
      let errors = 0;
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          let missing0;
          if (data.id === void 0 && (missing0 = "id") || data.familyId === void 0 && (missing0 = "familyId") || data.childId === void 0 && (missing0 = "childId") || data.sourceRecordId === void 0 && (missing0 = "sourceRecordId") || data.wordKey === void 0 && (missing0 = "wordKey") || data.word === void 0 && (missing0 = "word") || data.dueAt === void 0 && (missing0 = "dueAt") || data.status === void 0 && (missing0 = "status") || data.completedAt === void 0 && (missing0 = "completedAt")) {
            validate14.errors = [{ instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: missing0 }, message: "must have required property '" + missing0 + "'" }];
            return false;
          } else {
            const _errs1 = errors;
            for (const key0 in data) {
              if (!func7.call(schema15.properties, key0)) {
                validate14.errors = [{ instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" }];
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
                        validate14.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                        return false;
                      } else {
                        if (func2(data0) < 36) {
                          validate14.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                          return false;
                        } else {
                          if (!formats0.test(data0)) {
                            validate14.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                            return false;
                          }
                        }
                      }
                    } else {
                      validate14.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                      return false;
                    }
                  }
                }
                var valid0 = _errs2 === errors;
              } else {
                var valid0 = true;
              }
              if (valid0) {
                if (data.familyId !== void 0) {
                  let data1 = data.familyId;
                  const _errs4 = errors;
                  if (errors === _errs4) {
                    if (errors === _errs4) {
                      if (typeof data1 === "string") {
                        if (func2(data1) > 36) {
                          validate14.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                          return false;
                        } else {
                          if (func2(data1) < 36) {
                            validate14.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                            return false;
                          } else {
                            if (!formats0.test(data1)) {
                              validate14.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                              return false;
                            }
                          }
                        }
                      } else {
                        validate14.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                        return false;
                      }
                    }
                  }
                  var valid0 = _errs4 === errors;
                } else {
                  var valid0 = true;
                }
                if (valid0) {
                  if (data.childId !== void 0) {
                    let data2 = data.childId;
                    const _errs6 = errors;
                    if (errors === _errs6) {
                      if (errors === _errs6) {
                        if (typeof data2 === "string") {
                          if (func2(data2) > 36) {
                            validate14.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                            return false;
                          } else {
                            if (func2(data2) < 36) {
                              validate14.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                              return false;
                            } else {
                              if (!formats0.test(data2)) {
                                validate14.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                                return false;
                              }
                            }
                          }
                        } else {
                          validate14.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                          return false;
                        }
                      }
                    }
                    var valid0 = _errs6 === errors;
                  } else {
                    var valid0 = true;
                  }
                  if (valid0) {
                    if (data.sourceRecordId !== void 0) {
                      let data3 = data.sourceRecordId;
                      const _errs8 = errors;
                      if (errors === _errs8) {
                        if (errors === _errs8) {
                          if (typeof data3 === "string") {
                            if (func2(data3) > 36) {
                              validate14.errors = [{ instancePath: instancePath + "/sourceRecordId", schemaPath: "#/properties/sourceRecordId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                              return false;
                            } else {
                              if (func2(data3) < 36) {
                                validate14.errors = [{ instancePath: instancePath + "/sourceRecordId", schemaPath: "#/properties/sourceRecordId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                                return false;
                              } else {
                                if (!formats0.test(data3)) {
                                  validate14.errors = [{ instancePath: instancePath + "/sourceRecordId", schemaPath: "#/properties/sourceRecordId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                                  return false;
                                }
                              }
                            }
                          } else {
                            validate14.errors = [{ instancePath: instancePath + "/sourceRecordId", schemaPath: "#/properties/sourceRecordId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                            return false;
                          }
                        }
                      }
                      var valid0 = _errs8 === errors;
                    } else {
                      var valid0 = true;
                    }
                    if (valid0) {
                      if (data.wordKey !== void 0) {
                        let data4 = data.wordKey;
                        const _errs10 = errors;
                        if (errors === _errs10) {
                          if (typeof data4 === "string") {
                            if (func2(data4) > 400) {
                              validate14.errors = [{ instancePath: instancePath + "/wordKey", schemaPath: "#/properties/wordKey/maxLength", keyword: "maxLength", params: { limit: 400 }, message: "must NOT have more than 400 characters" }];
                              return false;
                            } else {
                              if (func2(data4) < 1) {
                                validate14.errors = [{ instancePath: instancePath + "/wordKey", schemaPath: "#/properties/wordKey/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                return false;
                              }
                            }
                          } else {
                            validate14.errors = [{ instancePath: instancePath + "/wordKey", schemaPath: "#/properties/wordKey/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                            return false;
                          }
                        }
                        var valid0 = _errs10 === errors;
                      } else {
                        var valid0 = true;
                      }
                      if (valid0) {
                        if (data.word !== void 0) {
                          let data5 = data.word;
                          const _errs12 = errors;
                          if (errors === _errs12) {
                            if (typeof data5 === "string") {
                              if (func2(data5) > 80) {
                                validate14.errors = [{ instancePath: instancePath + "/word", schemaPath: "#/properties/word/maxLength", keyword: "maxLength", params: { limit: 80 }, message: "must NOT have more than 80 characters" }];
                                return false;
                              } else {
                                if (func2(data5) < 1) {
                                  validate14.errors = [{ instancePath: instancePath + "/word", schemaPath: "#/properties/word/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                  return false;
                                }
                              }
                            } else {
                              validate14.errors = [{ instancePath: instancePath + "/word", schemaPath: "#/properties/word/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                              return false;
                            }
                          }
                          var valid0 = _errs12 === errors;
                        } else {
                          var valid0 = true;
                        }
                        if (valid0) {
                          if (data.dueAt !== void 0) {
                            let data6 = data.dueAt;
                            const _errs14 = errors;
                            if (errors === _errs14) {
                              if (errors === _errs14) {
                                if (typeof data6 === "string") {
                                  if (func2(data6) > 30) {
                                    validate14.errors = [{ instancePath: instancePath + "/dueAt", schemaPath: "#/properties/dueAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                    return false;
                                  } else {
                                    if (!pattern0.test(data6)) {
                                      validate14.errors = [{ instancePath: instancePath + "/dueAt", schemaPath: "#/properties/dueAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                      return false;
                                    } else {
                                      if (!formats4.validate(data6)) {
                                        validate14.errors = [{ instancePath: instancePath + "/dueAt", schemaPath: "#/properties/dueAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                        return false;
                                      }
                                    }
                                  }
                                } else {
                                  validate14.errors = [{ instancePath: instancePath + "/dueAt", schemaPath: "#/properties/dueAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                  return false;
                                }
                              }
                            }
                            var valid0 = _errs14 === errors;
                          } else {
                            var valid0 = true;
                          }
                          if (valid0) {
                            if (data.status !== void 0) {
                              let data7 = data.status;
                              const _errs16 = errors;
                              const _errs17 = errors;
                              let valid1 = false;
                              const _errs18 = errors;
                              if (typeof data7 !== "string") {
                                const err0 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                if (vErrors === null) {
                                  vErrors = [err0];
                                } else {
                                  vErrors.push(err0);
                                }
                                errors++;
                              }
                              if ("due" !== data7) {
                                const err1 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/0/const", keyword: "const", params: { allowedValue: "due" }, message: "must be equal to constant" };
                                if (vErrors === null) {
                                  vErrors = [err1];
                                } else {
                                  vErrors.push(err1);
                                }
                                errors++;
                              }
                              var _valid0 = _errs18 === errors;
                              valid1 = valid1 || _valid0;
                              if (!valid1) {
                                const _errs20 = errors;
                                if (typeof data7 !== "string") {
                                  const err2 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                  if (vErrors === null) {
                                    vErrors = [err2];
                                  } else {
                                    vErrors.push(err2);
                                  }
                                  errors++;
                                }
                                if ("completed" !== data7) {
                                  const err3 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/1/const", keyword: "const", params: { allowedValue: "completed" }, message: "must be equal to constant" };
                                  if (vErrors === null) {
                                    vErrors = [err3];
                                  } else {
                                    vErrors.push(err3);
                                  }
                                  errors++;
                                }
                                var _valid0 = _errs20 === errors;
                                valid1 = valid1 || _valid0;
                                if (!valid1) {
                                  const _errs22 = errors;
                                  if (typeof data7 !== "string") {
                                    const err4 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                    if (vErrors === null) {
                                      vErrors = [err4];
                                    } else {
                                      vErrors.push(err4);
                                    }
                                    errors++;
                                  }
                                  if ("skipped" !== data7) {
                                    const err5 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/2/const", keyword: "const", params: { allowedValue: "skipped" }, message: "must be equal to constant" };
                                    if (vErrors === null) {
                                      vErrors = [err5];
                                    } else {
                                      vErrors.push(err5);
                                    }
                                    errors++;
                                  }
                                  var _valid0 = _errs22 === errors;
                                  valid1 = valid1 || _valid0;
                                }
                              }
                              if (!valid1) {
                                const err6 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                if (vErrors === null) {
                                  vErrors = [err6];
                                } else {
                                  vErrors.push(err6);
                                }
                                errors++;
                                validate14.errors = vErrors;
                                return false;
                              } else {
                                errors = _errs17;
                                if (vErrors !== null) {
                                  if (_errs17) {
                                    vErrors.length = _errs17;
                                  } else {
                                    vErrors = null;
                                  }
                                }
                              }
                              var valid0 = _errs16 === errors;
                            } else {
                              var valid0 = true;
                            }
                            if (valid0) {
                              if (data.completedAt !== void 0) {
                                let data8 = data.completedAt;
                                const _errs24 = errors;
                                const _errs25 = errors;
                                let valid2 = false;
                                const _errs26 = errors;
                                if (errors === _errs26) {
                                  if (errors === _errs26) {
                                    if (typeof data8 === "string") {
                                      if (func2(data8) > 30) {
                                        const err7 = { instancePath: instancePath + "/completedAt", schemaPath: "#/properties/completedAt/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" };
                                        if (vErrors === null) {
                                          vErrors = [err7];
                                        } else {
                                          vErrors.push(err7);
                                        }
                                        errors++;
                                      } else {
                                        if (!pattern0.test(data8)) {
                                          const err8 = { instancePath: instancePath + "/completedAt", schemaPath: "#/properties/completedAt/anyOf/0/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' };
                                          if (vErrors === null) {
                                            vErrors = [err8];
                                          } else {
                                            vErrors.push(err8);
                                          }
                                          errors++;
                                        } else {
                                          if (!formats4.validate(data8)) {
                                            const err9 = { instancePath: instancePath + "/completedAt", schemaPath: "#/properties/completedAt/anyOf/0/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' };
                                            if (vErrors === null) {
                                              vErrors = [err9];
                                            } else {
                                              vErrors.push(err9);
                                            }
                                            errors++;
                                          }
                                        }
                                      }
                                    } else {
                                      const err10 = { instancePath: instancePath + "/completedAt", schemaPath: "#/properties/completedAt/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                      if (vErrors === null) {
                                        vErrors = [err10];
                                      } else {
                                        vErrors.push(err10);
                                      }
                                      errors++;
                                    }
                                  }
                                }
                                var _valid1 = _errs26 === errors;
                                valid2 = valid2 || _valid1;
                                if (!valid2) {
                                  const _errs28 = errors;
                                  if (data8 !== null) {
                                    const err11 = { instancePath: instancePath + "/completedAt", schemaPath: "#/properties/completedAt/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                                    if (vErrors === null) {
                                      vErrors = [err11];
                                    } else {
                                      vErrors.push(err11);
                                    }
                                    errors++;
                                  }
                                  var _valid1 = _errs28 === errors;
                                  valid2 = valid2 || _valid1;
                                }
                                if (!valid2) {
                                  const err12 = { instancePath: instancePath + "/completedAt", schemaPath: "#/properties/completedAt/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                  if (vErrors === null) {
                                    vErrors = [err12];
                                  } else {
                                    vErrors.push(err12);
                                  }
                                  errors++;
                                  validate14.errors = vErrors;
                                  return false;
                                } else {
                                  errors = _errs25;
                                  if (vErrors !== null) {
                                    if (_errs25) {
                                      vErrors.length = _errs25;
                                    } else {
                                      vErrors = null;
                                    }
                                  }
                                }
                                var valid0 = _errs24 === errors;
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
          validate14.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate14.errors = vErrors;
      return errors === 0;
    }
    exports.ReviewCompletionInput = validate15;
    function validate15(data, { instancePath = "", parentData, parentDataProperty, rootData = data } = {}) {
      let vErrors = null;
      let errors = 0;
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          let missing0;
          if (data.operationId === void 0 && (missing0 = "operationId") || data.reviewId === void 0 && (missing0 = "reviewId") || data.status === void 0 && (missing0 = "status")) {
            validate15.errors = [{ instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: missing0 }, message: "must have required property '" + missing0 + "'" }];
            return false;
          } else {
            const _errs1 = errors;
            for (const key0 in data) {
              if (!(key0 === "operationId" || key0 === "reviewId" || key0 === "status")) {
                validate15.errors = [{ instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" }];
                return false;
                break;
              }
            }
            if (_errs1 === errors) {
              if (data.operationId !== void 0) {
                let data0 = data.operationId;
                const _errs2 = errors;
                if (errors === _errs2) {
                  if (errors === _errs2) {
                    if (typeof data0 === "string") {
                      if (func2(data0) > 36) {
                        validate15.errors = [{ instancePath: instancePath + "/operationId", schemaPath: "#/properties/operationId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                        return false;
                      } else {
                        if (func2(data0) < 36) {
                          validate15.errors = [{ instancePath: instancePath + "/operationId", schemaPath: "#/properties/operationId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                          return false;
                        } else {
                          if (!formats0.test(data0)) {
                            validate15.errors = [{ instancePath: instancePath + "/operationId", schemaPath: "#/properties/operationId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                            return false;
                          }
                        }
                      }
                    } else {
                      validate15.errors = [{ instancePath: instancePath + "/operationId", schemaPath: "#/properties/operationId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                      return false;
                    }
                  }
                }
                var valid0 = _errs2 === errors;
              } else {
                var valid0 = true;
              }
              if (valid0) {
                if (data.reviewId !== void 0) {
                  let data1 = data.reviewId;
                  const _errs4 = errors;
                  if (errors === _errs4) {
                    if (errors === _errs4) {
                      if (typeof data1 === "string") {
                        if (func2(data1) > 36) {
                          validate15.errors = [{ instancePath: instancePath + "/reviewId", schemaPath: "#/properties/reviewId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                          return false;
                        } else {
                          if (func2(data1) < 36) {
                            validate15.errors = [{ instancePath: instancePath + "/reviewId", schemaPath: "#/properties/reviewId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                            return false;
                          } else {
                            if (!formats0.test(data1)) {
                              validate15.errors = [{ instancePath: instancePath + "/reviewId", schemaPath: "#/properties/reviewId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                              return false;
                            }
                          }
                        }
                      } else {
                        validate15.errors = [{ instancePath: instancePath + "/reviewId", schemaPath: "#/properties/reviewId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                        return false;
                      }
                    }
                  }
                  var valid0 = _errs4 === errors;
                } else {
                  var valid0 = true;
                }
                if (valid0) {
                  if (data.status !== void 0) {
                    let data2 = data.status;
                    const _errs6 = errors;
                    const _errs7 = errors;
                    let valid1 = false;
                    const _errs8 = errors;
                    if (typeof data2 !== "string") {
                      const err0 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                      if (vErrors === null) {
                        vErrors = [err0];
                      } else {
                        vErrors.push(err0);
                      }
                      errors++;
                    }
                    if ("completed" !== data2) {
                      const err1 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/0/const", keyword: "const", params: { allowedValue: "completed" }, message: "must be equal to constant" };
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
                        const err2 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                        if (vErrors === null) {
                          vErrors = [err2];
                        } else {
                          vErrors.push(err2);
                        }
                        errors++;
                      }
                      if ("skipped" !== data2) {
                        const err3 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/1/const", keyword: "const", params: { allowedValue: "skipped" }, message: "must be equal to constant" };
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
                      const err4 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                      if (vErrors === null) {
                        vErrors = [err4];
                      } else {
                        vErrors.push(err4);
                      }
                      errors++;
                      validate15.errors = vErrors;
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
          validate15.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate15.errors = vErrors;
      return errors === 0;
    }
    exports.FamilySuggestion = validate16;
    var schema17 = { "type": "object", "required": ["id", "familyId", "childId", "schemaVersion", "kind", "title", "reasonCodes", "reason", "adoptedAt", "feedback"], "properties": { "id": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "familyId": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "childId": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "schemaVersion": { "type": "number", "const": 1 }, "kind": { "anyOf": [{ "type": "string", "const": "word-practice" }, { "type": "string", "const": "replay" }, { "type": "string", "const": "independent" }, { "type": "string", "const": "general" }] }, "title": { "type": "string", "minLength": 1, "maxLength": 120 }, "reasonCodes": { "type": "array", "items": { "type": "string", "minLength": 1, "maxLength": 60 }, "maxItems": 8 }, "reason": { "type": "string", "minLength": 1, "maxLength": 300 }, "adoptedAt": { "anyOf": [{ "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, { "type": "null" }] }, "feedback": { "anyOf": [{ "type": "string", "const": "helpful" }, { "type": "string", "const": "not_helpful" }, { "type": "null" }] } }, "additionalProperties": false };
    function validate16(data, { instancePath = "", parentData, parentDataProperty, rootData = data } = {}) {
      let vErrors = null;
      let errors = 0;
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          let missing0;
          if (data.id === void 0 && (missing0 = "id") || data.familyId === void 0 && (missing0 = "familyId") || data.childId === void 0 && (missing0 = "childId") || data.schemaVersion === void 0 && (missing0 = "schemaVersion") || data.kind === void 0 && (missing0 = "kind") || data.title === void 0 && (missing0 = "title") || data.reasonCodes === void 0 && (missing0 = "reasonCodes") || data.reason === void 0 && (missing0 = "reason") || data.adoptedAt === void 0 && (missing0 = "adoptedAt") || data.feedback === void 0 && (missing0 = "feedback")) {
            validate16.errors = [{ instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: missing0 }, message: "must have required property '" + missing0 + "'" }];
            return false;
          } else {
            const _errs1 = errors;
            for (const key0 in data) {
              if (!func7.call(schema17.properties, key0)) {
                validate16.errors = [{ instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" }];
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
                        validate16.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                        return false;
                      } else {
                        if (func2(data0) < 36) {
                          validate16.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                          return false;
                        } else {
                          if (!formats0.test(data0)) {
                            validate16.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                            return false;
                          }
                        }
                      }
                    } else {
                      validate16.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                      return false;
                    }
                  }
                }
                var valid0 = _errs2 === errors;
              } else {
                var valid0 = true;
              }
              if (valid0) {
                if (data.familyId !== void 0) {
                  let data1 = data.familyId;
                  const _errs4 = errors;
                  if (errors === _errs4) {
                    if (errors === _errs4) {
                      if (typeof data1 === "string") {
                        if (func2(data1) > 36) {
                          validate16.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                          return false;
                        } else {
                          if (func2(data1) < 36) {
                            validate16.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                            return false;
                          } else {
                            if (!formats0.test(data1)) {
                              validate16.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                              return false;
                            }
                          }
                        }
                      } else {
                        validate16.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                        return false;
                      }
                    }
                  }
                  var valid0 = _errs4 === errors;
                } else {
                  var valid0 = true;
                }
                if (valid0) {
                  if (data.childId !== void 0) {
                    let data2 = data.childId;
                    const _errs6 = errors;
                    if (errors === _errs6) {
                      if (errors === _errs6) {
                        if (typeof data2 === "string") {
                          if (func2(data2) > 36) {
                            validate16.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                            return false;
                          } else {
                            if (func2(data2) < 36) {
                              validate16.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                              return false;
                            } else {
                              if (!formats0.test(data2)) {
                                validate16.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                                return false;
                              }
                            }
                          }
                        } else {
                          validate16.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                          return false;
                        }
                      }
                    }
                    var valid0 = _errs6 === errors;
                  } else {
                    var valid0 = true;
                  }
                  if (valid0) {
                    if (data.schemaVersion !== void 0) {
                      let data3 = data.schemaVersion;
                      const _errs8 = errors;
                      if (!(typeof data3 == "number" && isFinite(data3))) {
                        validate16.errors = [{ instancePath: instancePath + "/schemaVersion", schemaPath: "#/properties/schemaVersion/type", keyword: "type", params: { type: "number" }, message: "must be number" }];
                        return false;
                      }
                      if (1 !== data3) {
                        validate16.errors = [{ instancePath: instancePath + "/schemaVersion", schemaPath: "#/properties/schemaVersion/const", keyword: "const", params: { allowedValue: 1 }, message: "must be equal to constant" }];
                        return false;
                      }
                      var valid0 = _errs8 === errors;
                    } else {
                      var valid0 = true;
                    }
                    if (valid0) {
                      if (data.kind !== void 0) {
                        let data4 = data.kind;
                        const _errs10 = errors;
                        const _errs11 = errors;
                        let valid1 = false;
                        const _errs12 = errors;
                        if (typeof data4 !== "string") {
                          const err0 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                          if (vErrors === null) {
                            vErrors = [err0];
                          } else {
                            vErrors.push(err0);
                          }
                          errors++;
                        }
                        if ("word-practice" !== data4) {
                          const err1 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/0/const", keyword: "const", params: { allowedValue: "word-practice" }, message: "must be equal to constant" };
                          if (vErrors === null) {
                            vErrors = [err1];
                          } else {
                            vErrors.push(err1);
                          }
                          errors++;
                        }
                        var _valid0 = _errs12 === errors;
                        valid1 = valid1 || _valid0;
                        if (!valid1) {
                          const _errs14 = errors;
                          if (typeof data4 !== "string") {
                            const err2 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                            if (vErrors === null) {
                              vErrors = [err2];
                            } else {
                              vErrors.push(err2);
                            }
                            errors++;
                          }
                          if ("replay" !== data4) {
                            const err3 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/1/const", keyword: "const", params: { allowedValue: "replay" }, message: "must be equal to constant" };
                            if (vErrors === null) {
                              vErrors = [err3];
                            } else {
                              vErrors.push(err3);
                            }
                            errors++;
                          }
                          var _valid0 = _errs14 === errors;
                          valid1 = valid1 || _valid0;
                          if (!valid1) {
                            const _errs16 = errors;
                            if (typeof data4 !== "string") {
                              const err4 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                              if (vErrors === null) {
                                vErrors = [err4];
                              } else {
                                vErrors.push(err4);
                              }
                              errors++;
                            }
                            if ("independent" !== data4) {
                              const err5 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/2/const", keyword: "const", params: { allowedValue: "independent" }, message: "must be equal to constant" };
                              if (vErrors === null) {
                                vErrors = [err5];
                              } else {
                                vErrors.push(err5);
                              }
                              errors++;
                            }
                            var _valid0 = _errs16 === errors;
                            valid1 = valid1 || _valid0;
                            if (!valid1) {
                              const _errs18 = errors;
                              if (typeof data4 !== "string") {
                                const err6 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/3/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                if (vErrors === null) {
                                  vErrors = [err6];
                                } else {
                                  vErrors.push(err6);
                                }
                                errors++;
                              }
                              if ("general" !== data4) {
                                const err7 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/3/const", keyword: "const", params: { allowedValue: "general" }, message: "must be equal to constant" };
                                if (vErrors === null) {
                                  vErrors = [err7];
                                } else {
                                  vErrors.push(err7);
                                }
                                errors++;
                              }
                              var _valid0 = _errs18 === errors;
                              valid1 = valid1 || _valid0;
                            }
                          }
                        }
                        if (!valid1) {
                          const err8 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                          if (vErrors === null) {
                            vErrors = [err8];
                          } else {
                            vErrors.push(err8);
                          }
                          errors++;
                          validate16.errors = vErrors;
                          return false;
                        } else {
                          errors = _errs11;
                          if (vErrors !== null) {
                            if (_errs11) {
                              vErrors.length = _errs11;
                            } else {
                              vErrors = null;
                            }
                          }
                        }
                        var valid0 = _errs10 === errors;
                      } else {
                        var valid0 = true;
                      }
                      if (valid0) {
                        if (data.title !== void 0) {
                          let data5 = data.title;
                          const _errs20 = errors;
                          if (errors === _errs20) {
                            if (typeof data5 === "string") {
                              if (func2(data5) > 120) {
                                validate16.errors = [{ instancePath: instancePath + "/title", schemaPath: "#/properties/title/maxLength", keyword: "maxLength", params: { limit: 120 }, message: "must NOT have more than 120 characters" }];
                                return false;
                              } else {
                                if (func2(data5) < 1) {
                                  validate16.errors = [{ instancePath: instancePath + "/title", schemaPath: "#/properties/title/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                  return false;
                                }
                              }
                            } else {
                              validate16.errors = [{ instancePath: instancePath + "/title", schemaPath: "#/properties/title/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                              return false;
                            }
                          }
                          var valid0 = _errs20 === errors;
                        } else {
                          var valid0 = true;
                        }
                        if (valid0) {
                          if (data.reasonCodes !== void 0) {
                            let data6 = data.reasonCodes;
                            const _errs22 = errors;
                            if (errors === _errs22) {
                              if (Array.isArray(data6)) {
                                if (data6.length > 8) {
                                  validate16.errors = [{ instancePath: instancePath + "/reasonCodes", schemaPath: "#/properties/reasonCodes/maxItems", keyword: "maxItems", params: { limit: 8 }, message: "must NOT have more than 8 items" }];
                                  return false;
                                } else {
                                  var valid2 = true;
                                  const len0 = data6.length;
                                  for (let i0 = 0; i0 < len0; i0++) {
                                    let data7 = data6[i0];
                                    const _errs24 = errors;
                                    if (errors === _errs24) {
                                      if (typeof data7 === "string") {
                                        if (func2(data7) > 60) {
                                          validate16.errors = [{ instancePath: instancePath + "/reasonCodes/" + i0, schemaPath: "#/properties/reasonCodes/items/maxLength", keyword: "maxLength", params: { limit: 60 }, message: "must NOT have more than 60 characters" }];
                                          return false;
                                        } else {
                                          if (func2(data7) < 1) {
                                            validate16.errors = [{ instancePath: instancePath + "/reasonCodes/" + i0, schemaPath: "#/properties/reasonCodes/items/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                            return false;
                                          }
                                        }
                                      } else {
                                        validate16.errors = [{ instancePath: instancePath + "/reasonCodes/" + i0, schemaPath: "#/properties/reasonCodes/items/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                        return false;
                                      }
                                    }
                                    var valid2 = _errs24 === errors;
                                    if (!valid2) {
                                      break;
                                    }
                                  }
                                }
                              } else {
                                validate16.errors = [{ instancePath: instancePath + "/reasonCodes", schemaPath: "#/properties/reasonCodes/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                                return false;
                              }
                            }
                            var valid0 = _errs22 === errors;
                          } else {
                            var valid0 = true;
                          }
                          if (valid0) {
                            if (data.reason !== void 0) {
                              let data8 = data.reason;
                              const _errs26 = errors;
                              if (errors === _errs26) {
                                if (typeof data8 === "string") {
                                  if (func2(data8) > 300) {
                                    validate16.errors = [{ instancePath: instancePath + "/reason", schemaPath: "#/properties/reason/maxLength", keyword: "maxLength", params: { limit: 300 }, message: "must NOT have more than 300 characters" }];
                                    return false;
                                  } else {
                                    if (func2(data8) < 1) {
                                      validate16.errors = [{ instancePath: instancePath + "/reason", schemaPath: "#/properties/reason/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                      return false;
                                    }
                                  }
                                } else {
                                  validate16.errors = [{ instancePath: instancePath + "/reason", schemaPath: "#/properties/reason/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                  return false;
                                }
                              }
                              var valid0 = _errs26 === errors;
                            } else {
                              var valid0 = true;
                            }
                            if (valid0) {
                              if (data.adoptedAt !== void 0) {
                                let data9 = data.adoptedAt;
                                const _errs28 = errors;
                                const _errs29 = errors;
                                let valid3 = false;
                                const _errs30 = errors;
                                if (errors === _errs30) {
                                  if (errors === _errs30) {
                                    if (typeof data9 === "string") {
                                      if (func2(data9) > 30) {
                                        const err9 = { instancePath: instancePath + "/adoptedAt", schemaPath: "#/properties/adoptedAt/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" };
                                        if (vErrors === null) {
                                          vErrors = [err9];
                                        } else {
                                          vErrors.push(err9);
                                        }
                                        errors++;
                                      } else {
                                        if (!pattern0.test(data9)) {
                                          const err10 = { instancePath: instancePath + "/adoptedAt", schemaPath: "#/properties/adoptedAt/anyOf/0/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' };
                                          if (vErrors === null) {
                                            vErrors = [err10];
                                          } else {
                                            vErrors.push(err10);
                                          }
                                          errors++;
                                        } else {
                                          if (!formats4.validate(data9)) {
                                            const err11 = { instancePath: instancePath + "/adoptedAt", schemaPath: "#/properties/adoptedAt/anyOf/0/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' };
                                            if (vErrors === null) {
                                              vErrors = [err11];
                                            } else {
                                              vErrors.push(err11);
                                            }
                                            errors++;
                                          }
                                        }
                                      }
                                    } else {
                                      const err12 = { instancePath: instancePath + "/adoptedAt", schemaPath: "#/properties/adoptedAt/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                      if (vErrors === null) {
                                        vErrors = [err12];
                                      } else {
                                        vErrors.push(err12);
                                      }
                                      errors++;
                                    }
                                  }
                                }
                                var _valid1 = _errs30 === errors;
                                valid3 = valid3 || _valid1;
                                if (!valid3) {
                                  const _errs32 = errors;
                                  if (data9 !== null) {
                                    const err13 = { instancePath: instancePath + "/adoptedAt", schemaPath: "#/properties/adoptedAt/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                                    if (vErrors === null) {
                                      vErrors = [err13];
                                    } else {
                                      vErrors.push(err13);
                                    }
                                    errors++;
                                  }
                                  var _valid1 = _errs32 === errors;
                                  valid3 = valid3 || _valid1;
                                }
                                if (!valid3) {
                                  const err14 = { instancePath: instancePath + "/adoptedAt", schemaPath: "#/properties/adoptedAt/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                  if (vErrors === null) {
                                    vErrors = [err14];
                                  } else {
                                    vErrors.push(err14);
                                  }
                                  errors++;
                                  validate16.errors = vErrors;
                                  return false;
                                } else {
                                  errors = _errs29;
                                  if (vErrors !== null) {
                                    if (_errs29) {
                                      vErrors.length = _errs29;
                                    } else {
                                      vErrors = null;
                                    }
                                  }
                                }
                                var valid0 = _errs28 === errors;
                              } else {
                                var valid0 = true;
                              }
                              if (valid0) {
                                if (data.feedback !== void 0) {
                                  let data10 = data.feedback;
                                  const _errs34 = errors;
                                  const _errs35 = errors;
                                  let valid4 = false;
                                  const _errs36 = errors;
                                  if (typeof data10 !== "string") {
                                    const err15 = { instancePath: instancePath + "/feedback", schemaPath: "#/properties/feedback/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                    if (vErrors === null) {
                                      vErrors = [err15];
                                    } else {
                                      vErrors.push(err15);
                                    }
                                    errors++;
                                  }
                                  if ("helpful" !== data10) {
                                    const err16 = { instancePath: instancePath + "/feedback", schemaPath: "#/properties/feedback/anyOf/0/const", keyword: "const", params: { allowedValue: "helpful" }, message: "must be equal to constant" };
                                    if (vErrors === null) {
                                      vErrors = [err16];
                                    } else {
                                      vErrors.push(err16);
                                    }
                                    errors++;
                                  }
                                  var _valid2 = _errs36 === errors;
                                  valid4 = valid4 || _valid2;
                                  if (!valid4) {
                                    const _errs38 = errors;
                                    if (typeof data10 !== "string") {
                                      const err17 = { instancePath: instancePath + "/feedback", schemaPath: "#/properties/feedback/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                      if (vErrors === null) {
                                        vErrors = [err17];
                                      } else {
                                        vErrors.push(err17);
                                      }
                                      errors++;
                                    }
                                    if ("not_helpful" !== data10) {
                                      const err18 = { instancePath: instancePath + "/feedback", schemaPath: "#/properties/feedback/anyOf/1/const", keyword: "const", params: { allowedValue: "not_helpful" }, message: "must be equal to constant" };
                                      if (vErrors === null) {
                                        vErrors = [err18];
                                      } else {
                                        vErrors.push(err18);
                                      }
                                      errors++;
                                    }
                                    var _valid2 = _errs38 === errors;
                                    valid4 = valid4 || _valid2;
                                    if (!valid4) {
                                      const _errs40 = errors;
                                      if (data10 !== null) {
                                        const err19 = { instancePath: instancePath + "/feedback", schemaPath: "#/properties/feedback/anyOf/2/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                                        if (vErrors === null) {
                                          vErrors = [err19];
                                        } else {
                                          vErrors.push(err19);
                                        }
                                        errors++;
                                      }
                                      var _valid2 = _errs40 === errors;
                                      valid4 = valid4 || _valid2;
                                    }
                                  }
                                  if (!valid4) {
                                    const err20 = { instancePath: instancePath + "/feedback", schemaPath: "#/properties/feedback/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                    if (vErrors === null) {
                                      vErrors = [err20];
                                    } else {
                                      vErrors.push(err20);
                                    }
                                    errors++;
                                    validate16.errors = vErrors;
                                    return false;
                                  } else {
                                    errors = _errs35;
                                    if (vErrors !== null) {
                                      if (_errs35) {
                                        vErrors.length = _errs35;
                                      } else {
                                        vErrors = null;
                                      }
                                    }
                                  }
                                  var valid0 = _errs34 === errors;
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
          }
        } else {
          validate16.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate16.errors = vErrors;
      return errors === 0;
    }
    exports.SuggestionActionInput = validate17;
    function validate17(data, { instancePath = "", parentData, parentDataProperty, rootData = data } = {}) {
      let vErrors = null;
      let errors = 0;
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          let missing0;
          if (data.operationId === void 0 && (missing0 = "operationId") || data.suggestionId === void 0 && (missing0 = "suggestionId") || data.action === void 0 && (missing0 = "action")) {
            validate17.errors = [{ instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: missing0 }, message: "must have required property '" + missing0 + "'" }];
            return false;
          } else {
            const _errs1 = errors;
            for (const key0 in data) {
              if (!(key0 === "operationId" || key0 === "suggestionId" || key0 === "action")) {
                validate17.errors = [{ instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" }];
                return false;
                break;
              }
            }
            if (_errs1 === errors) {
              if (data.operationId !== void 0) {
                let data0 = data.operationId;
                const _errs2 = errors;
                if (errors === _errs2) {
                  if (errors === _errs2) {
                    if (typeof data0 === "string") {
                      if (func2(data0) > 36) {
                        validate17.errors = [{ instancePath: instancePath + "/operationId", schemaPath: "#/properties/operationId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                        return false;
                      } else {
                        if (func2(data0) < 36) {
                          validate17.errors = [{ instancePath: instancePath + "/operationId", schemaPath: "#/properties/operationId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                          return false;
                        } else {
                          if (!formats0.test(data0)) {
                            validate17.errors = [{ instancePath: instancePath + "/operationId", schemaPath: "#/properties/operationId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                            return false;
                          }
                        }
                      }
                    } else {
                      validate17.errors = [{ instancePath: instancePath + "/operationId", schemaPath: "#/properties/operationId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                      return false;
                    }
                  }
                }
                var valid0 = _errs2 === errors;
              } else {
                var valid0 = true;
              }
              if (valid0) {
                if (data.suggestionId !== void 0) {
                  let data1 = data.suggestionId;
                  const _errs4 = errors;
                  if (errors === _errs4) {
                    if (errors === _errs4) {
                      if (typeof data1 === "string") {
                        if (func2(data1) > 36) {
                          validate17.errors = [{ instancePath: instancePath + "/suggestionId", schemaPath: "#/properties/suggestionId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                          return false;
                        } else {
                          if (func2(data1) < 36) {
                            validate17.errors = [{ instancePath: instancePath + "/suggestionId", schemaPath: "#/properties/suggestionId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                            return false;
                          } else {
                            if (!formats0.test(data1)) {
                              validate17.errors = [{ instancePath: instancePath + "/suggestionId", schemaPath: "#/properties/suggestionId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                              return false;
                            }
                          }
                        }
                      } else {
                        validate17.errors = [{ instancePath: instancePath + "/suggestionId", schemaPath: "#/properties/suggestionId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                        return false;
                      }
                    }
                  }
                  var valid0 = _errs4 === errors;
                } else {
                  var valid0 = true;
                }
                if (valid0) {
                  if (data.action !== void 0) {
                    let data2 = data.action;
                    const _errs6 = errors;
                    const _errs7 = errors;
                    let valid1 = false;
                    const _errs8 = errors;
                    if (typeof data2 !== "string") {
                      const err0 = { instancePath: instancePath + "/action", schemaPath: "#/properties/action/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                      if (vErrors === null) {
                        vErrors = [err0];
                      } else {
                        vErrors.push(err0);
                      }
                      errors++;
                    }
                    if ("adopt" !== data2) {
                      const err1 = { instancePath: instancePath + "/action", schemaPath: "#/properties/action/anyOf/0/const", keyword: "const", params: { allowedValue: "adopt" }, message: "must be equal to constant" };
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
                        const err2 = { instancePath: instancePath + "/action", schemaPath: "#/properties/action/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                        if (vErrors === null) {
                          vErrors = [err2];
                        } else {
                          vErrors.push(err2);
                        }
                        errors++;
                      }
                      if ("clear" !== data2) {
                        const err3 = { instancePath: instancePath + "/action", schemaPath: "#/properties/action/anyOf/1/const", keyword: "const", params: { allowedValue: "clear" }, message: "must be equal to constant" };
                        if (vErrors === null) {
                          vErrors = [err3];
                        } else {
                          vErrors.push(err3);
                        }
                        errors++;
                      }
                      var _valid0 = _errs10 === errors;
                      valid1 = valid1 || _valid0;
                      if (!valid1) {
                        const _errs12 = errors;
                        if (typeof data2 !== "string") {
                          const err4 = { instancePath: instancePath + "/action", schemaPath: "#/properties/action/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                          if (vErrors === null) {
                            vErrors = [err4];
                          } else {
                            vErrors.push(err4);
                          }
                          errors++;
                        }
                        if ("helpful" !== data2) {
                          const err5 = { instancePath: instancePath + "/action", schemaPath: "#/properties/action/anyOf/2/const", keyword: "const", params: { allowedValue: "helpful" }, message: "must be equal to constant" };
                          if (vErrors === null) {
                            vErrors = [err5];
                          } else {
                            vErrors.push(err5);
                          }
                          errors++;
                        }
                        var _valid0 = _errs12 === errors;
                        valid1 = valid1 || _valid0;
                        if (!valid1) {
                          const _errs14 = errors;
                          if (typeof data2 !== "string") {
                            const err6 = { instancePath: instancePath + "/action", schemaPath: "#/properties/action/anyOf/3/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                            if (vErrors === null) {
                              vErrors = [err6];
                            } else {
                              vErrors.push(err6);
                            }
                            errors++;
                          }
                          if ("not_helpful" !== data2) {
                            const err7 = { instancePath: instancePath + "/action", schemaPath: "#/properties/action/anyOf/3/const", keyword: "const", params: { allowedValue: "not_helpful" }, message: "must be equal to constant" };
                            if (vErrors === null) {
                              vErrors = [err7];
                            } else {
                              vErrors.push(err7);
                            }
                            errors++;
                          }
                          var _valid0 = _errs14 === errors;
                          valid1 = valid1 || _valid0;
                        }
                      }
                    }
                    if (!valid1) {
                      const err8 = { instancePath: instancePath + "/action", schemaPath: "#/properties/action/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                      if (vErrors === null) {
                        vErrors = [err8];
                      } else {
                        vErrors.push(err8);
                      }
                      errors++;
                      validate17.errors = vErrors;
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
          validate17.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate17.errors = vErrors;
      return errors === 0;
    }
    exports.FamilyShare = validate18;
    var schema19 = { "type": "object", "required": ["id", "familyId", "childId", "schemaVersion", "objectIds", "recipientHint", "expiresAt", "createdAt", "revokedAt"], "properties": { "id": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "familyId": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "childId": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "schemaVersion": { "type": "number", "const": 1 }, "scope": { "anyOf": [{ "type": "string", "const": "course" }, { "type": "string", "const": "words" }, { "type": "string", "const": "artwork" }] }, "objectIds": { "type": "array", "items": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "minItems": 1, "maxItems": 50 }, "recipientHint": { "type": "string", "minLength": 1, "maxLength": 40 }, "expiresAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, "createdAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, "revokedAt": { "anyOf": [{ "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, { "type": "null" }] } }, "additionalProperties": false };
    function validate18(data, { instancePath = "", parentData, parentDataProperty, rootData = data } = {}) {
      let vErrors = null;
      let errors = 0;
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          let missing0;
          if (data.id === void 0 && (missing0 = "id") || data.familyId === void 0 && (missing0 = "familyId") || data.childId === void 0 && (missing0 = "childId") || data.schemaVersion === void 0 && (missing0 = "schemaVersion") || data.objectIds === void 0 && (missing0 = "objectIds") || data.recipientHint === void 0 && (missing0 = "recipientHint") || data.expiresAt === void 0 && (missing0 = "expiresAt") || data.createdAt === void 0 && (missing0 = "createdAt") || data.revokedAt === void 0 && (missing0 = "revokedAt")) {
            validate18.errors = [{ instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: missing0 }, message: "must have required property '" + missing0 + "'" }];
            return false;
          } else {
            const _errs1 = errors;
            for (const key0 in data) {
              if (!func7.call(schema19.properties, key0)) {
                validate18.errors = [{ instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" }];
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
                        validate18.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                        return false;
                      } else {
                        if (func2(data0) < 36) {
                          validate18.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                          return false;
                        } else {
                          if (!formats0.test(data0)) {
                            validate18.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                            return false;
                          }
                        }
                      }
                    } else {
                      validate18.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                      return false;
                    }
                  }
                }
                var valid0 = _errs2 === errors;
              } else {
                var valid0 = true;
              }
              if (valid0) {
                if (data.familyId !== void 0) {
                  let data1 = data.familyId;
                  const _errs4 = errors;
                  if (errors === _errs4) {
                    if (errors === _errs4) {
                      if (typeof data1 === "string") {
                        if (func2(data1) > 36) {
                          validate18.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                          return false;
                        } else {
                          if (func2(data1) < 36) {
                            validate18.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                            return false;
                          } else {
                            if (!formats0.test(data1)) {
                              validate18.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                              return false;
                            }
                          }
                        }
                      } else {
                        validate18.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                        return false;
                      }
                    }
                  }
                  var valid0 = _errs4 === errors;
                } else {
                  var valid0 = true;
                }
                if (valid0) {
                  if (data.childId !== void 0) {
                    let data2 = data.childId;
                    const _errs6 = errors;
                    if (errors === _errs6) {
                      if (errors === _errs6) {
                        if (typeof data2 === "string") {
                          if (func2(data2) > 36) {
                            validate18.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                            return false;
                          } else {
                            if (func2(data2) < 36) {
                              validate18.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                              return false;
                            } else {
                              if (!formats0.test(data2)) {
                                validate18.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                                return false;
                              }
                            }
                          }
                        } else {
                          validate18.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                          return false;
                        }
                      }
                    }
                    var valid0 = _errs6 === errors;
                  } else {
                    var valid0 = true;
                  }
                  if (valid0) {
                    if (data.schemaVersion !== void 0) {
                      let data3 = data.schemaVersion;
                      const _errs8 = errors;
                      if (!(typeof data3 == "number" && isFinite(data3))) {
                        validate18.errors = [{ instancePath: instancePath + "/schemaVersion", schemaPath: "#/properties/schemaVersion/type", keyword: "type", params: { type: "number" }, message: "must be number" }];
                        return false;
                      }
                      if (1 !== data3) {
                        validate18.errors = [{ instancePath: instancePath + "/schemaVersion", schemaPath: "#/properties/schemaVersion/const", keyword: "const", params: { allowedValue: 1 }, message: "must be equal to constant" }];
                        return false;
                      }
                      var valid0 = _errs8 === errors;
                    } else {
                      var valid0 = true;
                    }
                    if (valid0) {
                      if (data.scope !== void 0) {
                        let data4 = data.scope;
                        const _errs10 = errors;
                        const _errs11 = errors;
                        let valid1 = false;
                        const _errs12 = errors;
                        if (typeof data4 !== "string") {
                          const err0 = { instancePath: instancePath + "/scope", schemaPath: "#/properties/scope/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                          if (vErrors === null) {
                            vErrors = [err0];
                          } else {
                            vErrors.push(err0);
                          }
                          errors++;
                        }
                        if ("course" !== data4) {
                          const err1 = { instancePath: instancePath + "/scope", schemaPath: "#/properties/scope/anyOf/0/const", keyword: "const", params: { allowedValue: "course" }, message: "must be equal to constant" };
                          if (vErrors === null) {
                            vErrors = [err1];
                          } else {
                            vErrors.push(err1);
                          }
                          errors++;
                        }
                        var _valid0 = _errs12 === errors;
                        valid1 = valid1 || _valid0;
                        if (!valid1) {
                          const _errs14 = errors;
                          if (typeof data4 !== "string") {
                            const err2 = { instancePath: instancePath + "/scope", schemaPath: "#/properties/scope/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                            if (vErrors === null) {
                              vErrors = [err2];
                            } else {
                              vErrors.push(err2);
                            }
                            errors++;
                          }
                          if ("words" !== data4) {
                            const err3 = { instancePath: instancePath + "/scope", schemaPath: "#/properties/scope/anyOf/1/const", keyword: "const", params: { allowedValue: "words" }, message: "must be equal to constant" };
                            if (vErrors === null) {
                              vErrors = [err3];
                            } else {
                              vErrors.push(err3);
                            }
                            errors++;
                          }
                          var _valid0 = _errs14 === errors;
                          valid1 = valid1 || _valid0;
                          if (!valid1) {
                            const _errs16 = errors;
                            if (typeof data4 !== "string") {
                              const err4 = { instancePath: instancePath + "/scope", schemaPath: "#/properties/scope/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                              if (vErrors === null) {
                                vErrors = [err4];
                              } else {
                                vErrors.push(err4);
                              }
                              errors++;
                            }
                            if ("artwork" !== data4) {
                              const err5 = { instancePath: instancePath + "/scope", schemaPath: "#/properties/scope/anyOf/2/const", keyword: "const", params: { allowedValue: "artwork" }, message: "must be equal to constant" };
                              if (vErrors === null) {
                                vErrors = [err5];
                              } else {
                                vErrors.push(err5);
                              }
                              errors++;
                            }
                            var _valid0 = _errs16 === errors;
                            valid1 = valid1 || _valid0;
                          }
                        }
                        if (!valid1) {
                          const err6 = { instancePath: instancePath + "/scope", schemaPath: "#/properties/scope/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                          if (vErrors === null) {
                            vErrors = [err6];
                          } else {
                            vErrors.push(err6);
                          }
                          errors++;
                          validate18.errors = vErrors;
                          return false;
                        } else {
                          errors = _errs11;
                          if (vErrors !== null) {
                            if (_errs11) {
                              vErrors.length = _errs11;
                            } else {
                              vErrors = null;
                            }
                          }
                        }
                        var valid0 = _errs10 === errors;
                      } else {
                        var valid0 = true;
                      }
                      if (valid0) {
                        if (data.objectIds !== void 0) {
                          let data5 = data.objectIds;
                          const _errs18 = errors;
                          if (errors === _errs18) {
                            if (Array.isArray(data5)) {
                              if (data5.length > 50) {
                                validate18.errors = [{ instancePath: instancePath + "/objectIds", schemaPath: "#/properties/objectIds/maxItems", keyword: "maxItems", params: { limit: 50 }, message: "must NOT have more than 50 items" }];
                                return false;
                              } else {
                                if (data5.length < 1) {
                                  validate18.errors = [{ instancePath: instancePath + "/objectIds", schemaPath: "#/properties/objectIds/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" }];
                                  return false;
                                } else {
                                  var valid2 = true;
                                  const len0 = data5.length;
                                  for (let i0 = 0; i0 < len0; i0++) {
                                    let data6 = data5[i0];
                                    const _errs20 = errors;
                                    if (errors === _errs20) {
                                      if (errors === _errs20) {
                                        if (typeof data6 === "string") {
                                          if (func2(data6) > 36) {
                                            validate18.errors = [{ instancePath: instancePath + "/objectIds/" + i0, schemaPath: "#/properties/objectIds/items/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                                            return false;
                                          } else {
                                            if (func2(data6) < 36) {
                                              validate18.errors = [{ instancePath: instancePath + "/objectIds/" + i0, schemaPath: "#/properties/objectIds/items/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                                              return false;
                                            } else {
                                              if (!formats0.test(data6)) {
                                                validate18.errors = [{ instancePath: instancePath + "/objectIds/" + i0, schemaPath: "#/properties/objectIds/items/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                                                return false;
                                              }
                                            }
                                          }
                                        } else {
                                          validate18.errors = [{ instancePath: instancePath + "/objectIds/" + i0, schemaPath: "#/properties/objectIds/items/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                          return false;
                                        }
                                      }
                                    }
                                    var valid2 = _errs20 === errors;
                                    if (!valid2) {
                                      break;
                                    }
                                  }
                                }
                              }
                            } else {
                              validate18.errors = [{ instancePath: instancePath + "/objectIds", schemaPath: "#/properties/objectIds/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                              return false;
                            }
                          }
                          var valid0 = _errs18 === errors;
                        } else {
                          var valid0 = true;
                        }
                        if (valid0) {
                          if (data.recipientHint !== void 0) {
                            let data7 = data.recipientHint;
                            const _errs22 = errors;
                            if (errors === _errs22) {
                              if (typeof data7 === "string") {
                                if (func2(data7) > 40) {
                                  validate18.errors = [{ instancePath: instancePath + "/recipientHint", schemaPath: "#/properties/recipientHint/maxLength", keyword: "maxLength", params: { limit: 40 }, message: "must NOT have more than 40 characters" }];
                                  return false;
                                } else {
                                  if (func2(data7) < 1) {
                                    validate18.errors = [{ instancePath: instancePath + "/recipientHint", schemaPath: "#/properties/recipientHint/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                    return false;
                                  }
                                }
                              } else {
                                validate18.errors = [{ instancePath: instancePath + "/recipientHint", schemaPath: "#/properties/recipientHint/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                return false;
                              }
                            }
                            var valid0 = _errs22 === errors;
                          } else {
                            var valid0 = true;
                          }
                          if (valid0) {
                            if (data.expiresAt !== void 0) {
                              let data8 = data.expiresAt;
                              const _errs24 = errors;
                              if (errors === _errs24) {
                                if (errors === _errs24) {
                                  if (typeof data8 === "string") {
                                    if (func2(data8) > 30) {
                                      validate18.errors = [{ instancePath: instancePath + "/expiresAt", schemaPath: "#/properties/expiresAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                      return false;
                                    } else {
                                      if (!pattern0.test(data8)) {
                                        validate18.errors = [{ instancePath: instancePath + "/expiresAt", schemaPath: "#/properties/expiresAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                        return false;
                                      } else {
                                        if (!formats4.validate(data8)) {
                                          validate18.errors = [{ instancePath: instancePath + "/expiresAt", schemaPath: "#/properties/expiresAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                          return false;
                                        }
                                      }
                                    }
                                  } else {
                                    validate18.errors = [{ instancePath: instancePath + "/expiresAt", schemaPath: "#/properties/expiresAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                    return false;
                                  }
                                }
                              }
                              var valid0 = _errs24 === errors;
                            } else {
                              var valid0 = true;
                            }
                            if (valid0) {
                              if (data.createdAt !== void 0) {
                                let data9 = data.createdAt;
                                const _errs26 = errors;
                                if (errors === _errs26) {
                                  if (errors === _errs26) {
                                    if (typeof data9 === "string") {
                                      if (func2(data9) > 30) {
                                        validate18.errors = [{ instancePath: instancePath + "/createdAt", schemaPath: "#/properties/createdAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                        return false;
                                      } else {
                                        if (!pattern0.test(data9)) {
                                          validate18.errors = [{ instancePath: instancePath + "/createdAt", schemaPath: "#/properties/createdAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                          return false;
                                        } else {
                                          if (!formats4.validate(data9)) {
                                            validate18.errors = [{ instancePath: instancePath + "/createdAt", schemaPath: "#/properties/createdAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                            return false;
                                          }
                                        }
                                      }
                                    } else {
                                      validate18.errors = [{ instancePath: instancePath + "/createdAt", schemaPath: "#/properties/createdAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                      return false;
                                    }
                                  }
                                }
                                var valid0 = _errs26 === errors;
                              } else {
                                var valid0 = true;
                              }
                              if (valid0) {
                                if (data.revokedAt !== void 0) {
                                  let data10 = data.revokedAt;
                                  const _errs28 = errors;
                                  const _errs29 = errors;
                                  let valid3 = false;
                                  const _errs30 = errors;
                                  if (errors === _errs30) {
                                    if (errors === _errs30) {
                                      if (typeof data10 === "string") {
                                        if (func2(data10) > 30) {
                                          const err7 = { instancePath: instancePath + "/revokedAt", schemaPath: "#/properties/revokedAt/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" };
                                          if (vErrors === null) {
                                            vErrors = [err7];
                                          } else {
                                            vErrors.push(err7);
                                          }
                                          errors++;
                                        } else {
                                          if (!pattern0.test(data10)) {
                                            const err8 = { instancePath: instancePath + "/revokedAt", schemaPath: "#/properties/revokedAt/anyOf/0/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' };
                                            if (vErrors === null) {
                                              vErrors = [err8];
                                            } else {
                                              vErrors.push(err8);
                                            }
                                            errors++;
                                          } else {
                                            if (!formats4.validate(data10)) {
                                              const err9 = { instancePath: instancePath + "/revokedAt", schemaPath: "#/properties/revokedAt/anyOf/0/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' };
                                              if (vErrors === null) {
                                                vErrors = [err9];
                                              } else {
                                                vErrors.push(err9);
                                              }
                                              errors++;
                                            }
                                          }
                                        }
                                      } else {
                                        const err10 = { instancePath: instancePath + "/revokedAt", schemaPath: "#/properties/revokedAt/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                        if (vErrors === null) {
                                          vErrors = [err10];
                                        } else {
                                          vErrors.push(err10);
                                        }
                                        errors++;
                                      }
                                    }
                                  }
                                  var _valid1 = _errs30 === errors;
                                  valid3 = valid3 || _valid1;
                                  if (!valid3) {
                                    const _errs32 = errors;
                                    if (data10 !== null) {
                                      const err11 = { instancePath: instancePath + "/revokedAt", schemaPath: "#/properties/revokedAt/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                                      if (vErrors === null) {
                                        vErrors = [err11];
                                      } else {
                                        vErrors.push(err11);
                                      }
                                      errors++;
                                    }
                                    var _valid1 = _errs32 === errors;
                                    valid3 = valid3 || _valid1;
                                  }
                                  if (!valid3) {
                                    const err12 = { instancePath: instancePath + "/revokedAt", schemaPath: "#/properties/revokedAt/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                    if (vErrors === null) {
                                      vErrors = [err12];
                                    } else {
                                      vErrors.push(err12);
                                    }
                                    errors++;
                                    validate18.errors = vErrors;
                                    return false;
                                  } else {
                                    errors = _errs29;
                                    if (vErrors !== null) {
                                      if (_errs29) {
                                        vErrors.length = _errs29;
                                      } else {
                                        vErrors = null;
                                      }
                                    }
                                  }
                                  var valid0 = _errs28 === errors;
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
          }
        } else {
          validate18.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate18.errors = vErrors;
      return errors === 0;
    }
    exports.ShareCreateInput = validate19;
    function validate19(data, { instancePath = "", parentData, parentDataProperty, rootData = data } = {}) {
      let vErrors = null;
      let errors = 0;
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          let missing0;
          if (data.operationId === void 0 && (missing0 = "operationId") || data.childId === void 0 && (missing0 = "childId") || data.objectIds === void 0 && (missing0 = "objectIds") || data.recipientHint === void 0 && (missing0 = "recipientHint") || data.expiresInDays === void 0 && (missing0 = "expiresInDays")) {
            validate19.errors = [{ instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: missing0 }, message: "must have required property '" + missing0 + "'" }];
            return false;
          } else {
            const _errs1 = errors;
            for (const key0 in data) {
              if (!(key0 === "operationId" || key0 === "childId" || key0 === "scope" || key0 === "objectIds" || key0 === "recipientHint" || key0 === "expiresInDays")) {
                validate19.errors = [{ instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" }];
                return false;
                break;
              }
            }
            if (_errs1 === errors) {
              if (data.operationId !== void 0) {
                let data0 = data.operationId;
                const _errs2 = errors;
                if (errors === _errs2) {
                  if (errors === _errs2) {
                    if (typeof data0 === "string") {
                      if (func2(data0) > 36) {
                        validate19.errors = [{ instancePath: instancePath + "/operationId", schemaPath: "#/properties/operationId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                        return false;
                      } else {
                        if (func2(data0) < 36) {
                          validate19.errors = [{ instancePath: instancePath + "/operationId", schemaPath: "#/properties/operationId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                          return false;
                        } else {
                          if (!formats0.test(data0)) {
                            validate19.errors = [{ instancePath: instancePath + "/operationId", schemaPath: "#/properties/operationId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                            return false;
                          }
                        }
                      }
                    } else {
                      validate19.errors = [{ instancePath: instancePath + "/operationId", schemaPath: "#/properties/operationId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                      return false;
                    }
                  }
                }
                var valid0 = _errs2 === errors;
              } else {
                var valid0 = true;
              }
              if (valid0) {
                if (data.childId !== void 0) {
                  let data1 = data.childId;
                  const _errs4 = errors;
                  if (errors === _errs4) {
                    if (errors === _errs4) {
                      if (typeof data1 === "string") {
                        if (func2(data1) > 36) {
                          validate19.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                          return false;
                        } else {
                          if (func2(data1) < 36) {
                            validate19.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                            return false;
                          } else {
                            if (!formats0.test(data1)) {
                              validate19.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                              return false;
                            }
                          }
                        }
                      } else {
                        validate19.errors = [{ instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                        return false;
                      }
                    }
                  }
                  var valid0 = _errs4 === errors;
                } else {
                  var valid0 = true;
                }
                if (valid0) {
                  if (data.scope !== void 0) {
                    let data2 = data.scope;
                    const _errs6 = errors;
                    const _errs7 = errors;
                    let valid1 = false;
                    const _errs8 = errors;
                    if (typeof data2 !== "string") {
                      const err0 = { instancePath: instancePath + "/scope", schemaPath: "#/properties/scope/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                      if (vErrors === null) {
                        vErrors = [err0];
                      } else {
                        vErrors.push(err0);
                      }
                      errors++;
                    }
                    if ("course" !== data2) {
                      const err1 = { instancePath: instancePath + "/scope", schemaPath: "#/properties/scope/anyOf/0/const", keyword: "const", params: { allowedValue: "course" }, message: "must be equal to constant" };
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
                        const err2 = { instancePath: instancePath + "/scope", schemaPath: "#/properties/scope/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                        if (vErrors === null) {
                          vErrors = [err2];
                        } else {
                          vErrors.push(err2);
                        }
                        errors++;
                      }
                      if ("words" !== data2) {
                        const err3 = { instancePath: instancePath + "/scope", schemaPath: "#/properties/scope/anyOf/1/const", keyword: "const", params: { allowedValue: "words" }, message: "must be equal to constant" };
                        if (vErrors === null) {
                          vErrors = [err3];
                        } else {
                          vErrors.push(err3);
                        }
                        errors++;
                      }
                      var _valid0 = _errs10 === errors;
                      valid1 = valid1 || _valid0;
                      if (!valid1) {
                        const _errs12 = errors;
                        if (typeof data2 !== "string") {
                          const err4 = { instancePath: instancePath + "/scope", schemaPath: "#/properties/scope/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                          if (vErrors === null) {
                            vErrors = [err4];
                          } else {
                            vErrors.push(err4);
                          }
                          errors++;
                        }
                        if ("artwork" !== data2) {
                          const err5 = { instancePath: instancePath + "/scope", schemaPath: "#/properties/scope/anyOf/2/const", keyword: "const", params: { allowedValue: "artwork" }, message: "must be equal to constant" };
                          if (vErrors === null) {
                            vErrors = [err5];
                          } else {
                            vErrors.push(err5);
                          }
                          errors++;
                        }
                        var _valid0 = _errs12 === errors;
                        valid1 = valid1 || _valid0;
                      }
                    }
                    if (!valid1) {
                      const err6 = { instancePath: instancePath + "/scope", schemaPath: "#/properties/scope/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                      if (vErrors === null) {
                        vErrors = [err6];
                      } else {
                        vErrors.push(err6);
                      }
                      errors++;
                      validate19.errors = vErrors;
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
                  if (valid0) {
                    if (data.objectIds !== void 0) {
                      let data3 = data.objectIds;
                      const _errs14 = errors;
                      if (errors === _errs14) {
                        if (Array.isArray(data3)) {
                          if (data3.length > 50) {
                            validate19.errors = [{ instancePath: instancePath + "/objectIds", schemaPath: "#/properties/objectIds/maxItems", keyword: "maxItems", params: { limit: 50 }, message: "must NOT have more than 50 items" }];
                            return false;
                          } else {
                            if (data3.length < 1) {
                              validate19.errors = [{ instancePath: instancePath + "/objectIds", schemaPath: "#/properties/objectIds/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" }];
                              return false;
                            } else {
                              var valid2 = true;
                              const len0 = data3.length;
                              for (let i0 = 0; i0 < len0; i0++) {
                                let data4 = data3[i0];
                                const _errs16 = errors;
                                if (errors === _errs16) {
                                  if (errors === _errs16) {
                                    if (typeof data4 === "string") {
                                      if (func2(data4) > 36) {
                                        validate19.errors = [{ instancePath: instancePath + "/objectIds/" + i0, schemaPath: "#/properties/objectIds/items/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                                        return false;
                                      } else {
                                        if (func2(data4) < 36) {
                                          validate19.errors = [{ instancePath: instancePath + "/objectIds/" + i0, schemaPath: "#/properties/objectIds/items/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                                          return false;
                                        } else {
                                          if (!formats0.test(data4)) {
                                            validate19.errors = [{ instancePath: instancePath + "/objectIds/" + i0, schemaPath: "#/properties/objectIds/items/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                                            return false;
                                          }
                                        }
                                      }
                                    } else {
                                      validate19.errors = [{ instancePath: instancePath + "/objectIds/" + i0, schemaPath: "#/properties/objectIds/items/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                      return false;
                                    }
                                  }
                                }
                                var valid2 = _errs16 === errors;
                                if (!valid2) {
                                  break;
                                }
                              }
                            }
                          }
                        } else {
                          validate19.errors = [{ instancePath: instancePath + "/objectIds", schemaPath: "#/properties/objectIds/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                          return false;
                        }
                      }
                      var valid0 = _errs14 === errors;
                    } else {
                      var valid0 = true;
                    }
                    if (valid0) {
                      if (data.recipientHint !== void 0) {
                        let data5 = data.recipientHint;
                        const _errs18 = errors;
                        if (errors === _errs18) {
                          if (typeof data5 === "string") {
                            if (func2(data5) > 40) {
                              validate19.errors = [{ instancePath: instancePath + "/recipientHint", schemaPath: "#/properties/recipientHint/maxLength", keyword: "maxLength", params: { limit: 40 }, message: "must NOT have more than 40 characters" }];
                              return false;
                            } else {
                              if (func2(data5) < 1) {
                                validate19.errors = [{ instancePath: instancePath + "/recipientHint", schemaPath: "#/properties/recipientHint/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" }];
                                return false;
                              }
                            }
                          } else {
                            validate19.errors = [{ instancePath: instancePath + "/recipientHint", schemaPath: "#/properties/recipientHint/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                            return false;
                          }
                        }
                        var valid0 = _errs18 === errors;
                      } else {
                        var valid0 = true;
                      }
                      if (valid0) {
                        if (data.expiresInDays !== void 0) {
                          let data6 = data.expiresInDays;
                          const _errs20 = errors;
                          if (!(typeof data6 == "number" && (!(data6 % 1) && !isNaN(data6)) && isFinite(data6))) {
                            validate19.errors = [{ instancePath: instancePath + "/expiresInDays", schemaPath: "#/properties/expiresInDays/type", keyword: "type", params: { type: "integer" }, message: "must be integer" }];
                            return false;
                          }
                          if (errors === _errs20) {
                            if (typeof data6 == "number" && isFinite(data6)) {
                              if (data6 > 30 || isNaN(data6)) {
                                validate19.errors = [{ instancePath: instancePath + "/expiresInDays", schemaPath: "#/properties/expiresInDays/maximum", keyword: "maximum", params: { comparison: "<=", limit: 30 }, message: "must be <= 30" }];
                                return false;
                              } else {
                                if (data6 < 1 || isNaN(data6)) {
                                  validate19.errors = [{ instancePath: instancePath + "/expiresInDays", schemaPath: "#/properties/expiresInDays/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" }];
                                  return false;
                                }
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
            }
          }
        } else {
          validate19.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate19.errors = vErrors;
      return errors === 0;
    }
    exports.DataTask = validate20;
    var schema21 = { "type": "object", "required": ["id", "familyId", "schemaVersion", "kind", "childId", "status", "total", "completed", "errorCode", "createdAt", "updatedAt", "expiresAt"], "properties": { "id": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "familyId": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "schemaVersion": { "type": "number", "const": 1 }, "kind": { "anyOf": [{ "type": "string", "const": "childDeletion" }, { "type": "string", "const": "adultDeletion" }, { "type": "string", "const": "familyDeletion" }, { "type": "string", "const": "consentWithdrawal" }, { "type": "string", "const": "export" }] }, "childId": { "anyOf": [{ "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, { "type": "null" }] }, "status": { "anyOf": [{ "type": "string", "const": "queued" }, { "type": "string", "const": "running" }, { "type": "string", "const": "completed" }, { "type": "string", "const": "failed" }] }, "total": { "type": "integer", "minimum": 0 }, "completed": { "type": "integer", "minimum": 0 }, "errorCode": { "anyOf": [{ "type": "string", "minLength": 1, "maxLength": 80 }, { "type": "null" }] }, "createdAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, "updatedAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, "expiresAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 } }, "additionalProperties": false };
    function validate20(data, { instancePath = "", parentData, parentDataProperty, rootData = data } = {}) {
      let vErrors = null;
      let errors = 0;
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          let missing0;
          if (data.id === void 0 && (missing0 = "id") || data.familyId === void 0 && (missing0 = "familyId") || data.schemaVersion === void 0 && (missing0 = "schemaVersion") || data.kind === void 0 && (missing0 = "kind") || data.childId === void 0 && (missing0 = "childId") || data.status === void 0 && (missing0 = "status") || data.total === void 0 && (missing0 = "total") || data.completed === void 0 && (missing0 = "completed") || data.errorCode === void 0 && (missing0 = "errorCode") || data.createdAt === void 0 && (missing0 = "createdAt") || data.updatedAt === void 0 && (missing0 = "updatedAt") || data.expiresAt === void 0 && (missing0 = "expiresAt")) {
            validate20.errors = [{ instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: missing0 }, message: "must have required property '" + missing0 + "'" }];
            return false;
          } else {
            const _errs1 = errors;
            for (const key0 in data) {
              if (!func7.call(schema21.properties, key0)) {
                validate20.errors = [{ instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" }];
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
                        validate20.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                        return false;
                      } else {
                        if (func2(data0) < 36) {
                          validate20.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                          return false;
                        } else {
                          if (!formats0.test(data0)) {
                            validate20.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                            return false;
                          }
                        }
                      }
                    } else {
                      validate20.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                      return false;
                    }
                  }
                }
                var valid0 = _errs2 === errors;
              } else {
                var valid0 = true;
              }
              if (valid0) {
                if (data.familyId !== void 0) {
                  let data1 = data.familyId;
                  const _errs4 = errors;
                  if (errors === _errs4) {
                    if (errors === _errs4) {
                      if (typeof data1 === "string") {
                        if (func2(data1) > 36) {
                          validate20.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                          return false;
                        } else {
                          if (func2(data1) < 36) {
                            validate20.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                            return false;
                          } else {
                            if (!formats0.test(data1)) {
                              validate20.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                              return false;
                            }
                          }
                        }
                      } else {
                        validate20.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                        return false;
                      }
                    }
                  }
                  var valid0 = _errs4 === errors;
                } else {
                  var valid0 = true;
                }
                if (valid0) {
                  if (data.schemaVersion !== void 0) {
                    let data2 = data.schemaVersion;
                    const _errs6 = errors;
                    if (!(typeof data2 == "number" && isFinite(data2))) {
                      validate20.errors = [{ instancePath: instancePath + "/schemaVersion", schemaPath: "#/properties/schemaVersion/type", keyword: "type", params: { type: "number" }, message: "must be number" }];
                      return false;
                    }
                    if (1 !== data2) {
                      validate20.errors = [{ instancePath: instancePath + "/schemaVersion", schemaPath: "#/properties/schemaVersion/const", keyword: "const", params: { allowedValue: 1 }, message: "must be equal to constant" }];
                      return false;
                    }
                    var valid0 = _errs6 === errors;
                  } else {
                    var valid0 = true;
                  }
                  if (valid0) {
                    if (data.kind !== void 0) {
                      let data3 = data.kind;
                      const _errs8 = errors;
                      const _errs9 = errors;
                      let valid1 = false;
                      const _errs10 = errors;
                      if (typeof data3 !== "string") {
                        const err0 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                        if (vErrors === null) {
                          vErrors = [err0];
                        } else {
                          vErrors.push(err0);
                        }
                        errors++;
                      }
                      if ("childDeletion" !== data3) {
                        const err1 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/0/const", keyword: "const", params: { allowedValue: "childDeletion" }, message: "must be equal to constant" };
                        if (vErrors === null) {
                          vErrors = [err1];
                        } else {
                          vErrors.push(err1);
                        }
                        errors++;
                      }
                      var _valid0 = _errs10 === errors;
                      valid1 = valid1 || _valid0;
                      if (!valid1) {
                        const _errs12 = errors;
                        if (typeof data3 !== "string") {
                          const err2 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                          if (vErrors === null) {
                            vErrors = [err2];
                          } else {
                            vErrors.push(err2);
                          }
                          errors++;
                        }
                        if ("adultDeletion" !== data3) {
                          const err3 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/1/const", keyword: "const", params: { allowedValue: "adultDeletion" }, message: "must be equal to constant" };
                          if (vErrors === null) {
                            vErrors = [err3];
                          } else {
                            vErrors.push(err3);
                          }
                          errors++;
                        }
                        var _valid0 = _errs12 === errors;
                        valid1 = valid1 || _valid0;
                        if (!valid1) {
                          const _errs14 = errors;
                          if (typeof data3 !== "string") {
                            const err4 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                            if (vErrors === null) {
                              vErrors = [err4];
                            } else {
                              vErrors.push(err4);
                            }
                            errors++;
                          }
                          if ("familyDeletion" !== data3) {
                            const err5 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/2/const", keyword: "const", params: { allowedValue: "familyDeletion" }, message: "must be equal to constant" };
                            if (vErrors === null) {
                              vErrors = [err5];
                            } else {
                              vErrors.push(err5);
                            }
                            errors++;
                          }
                          var _valid0 = _errs14 === errors;
                          valid1 = valid1 || _valid0;
                          if (!valid1) {
                            const _errs16 = errors;
                            if (typeof data3 !== "string") {
                              const err6 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/3/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                              if (vErrors === null) {
                                vErrors = [err6];
                              } else {
                                vErrors.push(err6);
                              }
                              errors++;
                            }
                            if ("consentWithdrawal" !== data3) {
                              const err7 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/3/const", keyword: "const", params: { allowedValue: "consentWithdrawal" }, message: "must be equal to constant" };
                              if (vErrors === null) {
                                vErrors = [err7];
                              } else {
                                vErrors.push(err7);
                              }
                              errors++;
                            }
                            var _valid0 = _errs16 === errors;
                            valid1 = valid1 || _valid0;
                            if (!valid1) {
                              const _errs18 = errors;
                              if (typeof data3 !== "string") {
                                const err8 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/4/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                if (vErrors === null) {
                                  vErrors = [err8];
                                } else {
                                  vErrors.push(err8);
                                }
                                errors++;
                              }
                              if ("export" !== data3) {
                                const err9 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/4/const", keyword: "const", params: { allowedValue: "export" }, message: "must be equal to constant" };
                                if (vErrors === null) {
                                  vErrors = [err9];
                                } else {
                                  vErrors.push(err9);
                                }
                                errors++;
                              }
                              var _valid0 = _errs18 === errors;
                              valid1 = valid1 || _valid0;
                            }
                          }
                        }
                      }
                      if (!valid1) {
                        const err10 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                        if (vErrors === null) {
                          vErrors = [err10];
                        } else {
                          vErrors.push(err10);
                        }
                        errors++;
                        validate20.errors = vErrors;
                        return false;
                      } else {
                        errors = _errs9;
                        if (vErrors !== null) {
                          if (_errs9) {
                            vErrors.length = _errs9;
                          } else {
                            vErrors = null;
                          }
                        }
                      }
                      var valid0 = _errs8 === errors;
                    } else {
                      var valid0 = true;
                    }
                    if (valid0) {
                      if (data.childId !== void 0) {
                        let data4 = data.childId;
                        const _errs20 = errors;
                        const _errs21 = errors;
                        let valid2 = false;
                        const _errs22 = errors;
                        if (errors === _errs22) {
                          if (errors === _errs22) {
                            if (typeof data4 === "string") {
                              if (func2(data4) > 36) {
                                const err11 = { instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" };
                                if (vErrors === null) {
                                  vErrors = [err11];
                                } else {
                                  vErrors.push(err11);
                                }
                                errors++;
                              } else {
                                if (func2(data4) < 36) {
                                  const err12 = { instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/anyOf/0/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" };
                                  if (vErrors === null) {
                                    vErrors = [err12];
                                  } else {
                                    vErrors.push(err12);
                                  }
                                  errors++;
                                } else {
                                  if (!formats0.test(data4)) {
                                    const err13 = { instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/anyOf/0/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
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
                              const err14 = { instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                              if (vErrors === null) {
                                vErrors = [err14];
                              } else {
                                vErrors.push(err14);
                              }
                              errors++;
                            }
                          }
                        }
                        var _valid1 = _errs22 === errors;
                        valid2 = valid2 || _valid1;
                        if (!valid2) {
                          const _errs24 = errors;
                          if (data4 !== null) {
                            const err15 = { instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                            if (vErrors === null) {
                              vErrors = [err15];
                            } else {
                              vErrors.push(err15);
                            }
                            errors++;
                          }
                          var _valid1 = _errs24 === errors;
                          valid2 = valid2 || _valid1;
                        }
                        if (!valid2) {
                          const err16 = { instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                          if (vErrors === null) {
                            vErrors = [err16];
                          } else {
                            vErrors.push(err16);
                          }
                          errors++;
                          validate20.errors = vErrors;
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
                      if (valid0) {
                        if (data.status !== void 0) {
                          let data5 = data.status;
                          const _errs26 = errors;
                          const _errs27 = errors;
                          let valid3 = false;
                          const _errs28 = errors;
                          if (typeof data5 !== "string") {
                            const err17 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                            if (vErrors === null) {
                              vErrors = [err17];
                            } else {
                              vErrors.push(err17);
                            }
                            errors++;
                          }
                          if ("queued" !== data5) {
                            const err18 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/0/const", keyword: "const", params: { allowedValue: "queued" }, message: "must be equal to constant" };
                            if (vErrors === null) {
                              vErrors = [err18];
                            } else {
                              vErrors.push(err18);
                            }
                            errors++;
                          }
                          var _valid2 = _errs28 === errors;
                          valid3 = valid3 || _valid2;
                          if (!valid3) {
                            const _errs30 = errors;
                            if (typeof data5 !== "string") {
                              const err19 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                              if (vErrors === null) {
                                vErrors = [err19];
                              } else {
                                vErrors.push(err19);
                              }
                              errors++;
                            }
                            if ("running" !== data5) {
                              const err20 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/1/const", keyword: "const", params: { allowedValue: "running" }, message: "must be equal to constant" };
                              if (vErrors === null) {
                                vErrors = [err20];
                              } else {
                                vErrors.push(err20);
                              }
                              errors++;
                            }
                            var _valid2 = _errs30 === errors;
                            valid3 = valid3 || _valid2;
                            if (!valid3) {
                              const _errs32 = errors;
                              if (typeof data5 !== "string") {
                                const err21 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                if (vErrors === null) {
                                  vErrors = [err21];
                                } else {
                                  vErrors.push(err21);
                                }
                                errors++;
                              }
                              if ("completed" !== data5) {
                                const err22 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/2/const", keyword: "const", params: { allowedValue: "completed" }, message: "must be equal to constant" };
                                if (vErrors === null) {
                                  vErrors = [err22];
                                } else {
                                  vErrors.push(err22);
                                }
                                errors++;
                              }
                              var _valid2 = _errs32 === errors;
                              valid3 = valid3 || _valid2;
                              if (!valid3) {
                                const _errs34 = errors;
                                if (typeof data5 !== "string") {
                                  const err23 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/3/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                  if (vErrors === null) {
                                    vErrors = [err23];
                                  } else {
                                    vErrors.push(err23);
                                  }
                                  errors++;
                                }
                                if ("failed" !== data5) {
                                  const err24 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/3/const", keyword: "const", params: { allowedValue: "failed" }, message: "must be equal to constant" };
                                  if (vErrors === null) {
                                    vErrors = [err24];
                                  } else {
                                    vErrors.push(err24);
                                  }
                                  errors++;
                                }
                                var _valid2 = _errs34 === errors;
                                valid3 = valid3 || _valid2;
                              }
                            }
                          }
                          if (!valid3) {
                            const err25 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                            if (vErrors === null) {
                              vErrors = [err25];
                            } else {
                              vErrors.push(err25);
                            }
                            errors++;
                            validate20.errors = vErrors;
                            return false;
                          } else {
                            errors = _errs27;
                            if (vErrors !== null) {
                              if (_errs27) {
                                vErrors.length = _errs27;
                              } else {
                                vErrors = null;
                              }
                            }
                          }
                          var valid0 = _errs26 === errors;
                        } else {
                          var valid0 = true;
                        }
                        if (valid0) {
                          if (data.total !== void 0) {
                            let data6 = data.total;
                            const _errs36 = errors;
                            if (!(typeof data6 == "number" && (!(data6 % 1) && !isNaN(data6)) && isFinite(data6))) {
                              validate20.errors = [{ instancePath: instancePath + "/total", schemaPath: "#/properties/total/type", keyword: "type", params: { type: "integer" }, message: "must be integer" }];
                              return false;
                            }
                            if (errors === _errs36) {
                              if (typeof data6 == "number" && isFinite(data6)) {
                                if (data6 < 0 || isNaN(data6)) {
                                  validate20.errors = [{ instancePath: instancePath + "/total", schemaPath: "#/properties/total/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" }];
                                  return false;
                                }
                              }
                            }
                            var valid0 = _errs36 === errors;
                          } else {
                            var valid0 = true;
                          }
                          if (valid0) {
                            if (data.completed !== void 0) {
                              let data7 = data.completed;
                              const _errs38 = errors;
                              if (!(typeof data7 == "number" && (!(data7 % 1) && !isNaN(data7)) && isFinite(data7))) {
                                validate20.errors = [{ instancePath: instancePath + "/completed", schemaPath: "#/properties/completed/type", keyword: "type", params: { type: "integer" }, message: "must be integer" }];
                                return false;
                              }
                              if (errors === _errs38) {
                                if (typeof data7 == "number" && isFinite(data7)) {
                                  if (data7 < 0 || isNaN(data7)) {
                                    validate20.errors = [{ instancePath: instancePath + "/completed", schemaPath: "#/properties/completed/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" }];
                                    return false;
                                  }
                                }
                              }
                              var valid0 = _errs38 === errors;
                            } else {
                              var valid0 = true;
                            }
                            if (valid0) {
                              if (data.errorCode !== void 0) {
                                let data8 = data.errorCode;
                                const _errs40 = errors;
                                const _errs41 = errors;
                                let valid4 = false;
                                const _errs42 = errors;
                                if (errors === _errs42) {
                                  if (typeof data8 === "string") {
                                    if (func2(data8) > 80) {
                                      const err26 = { instancePath: instancePath + "/errorCode", schemaPath: "#/properties/errorCode/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 80 }, message: "must NOT have more than 80 characters" };
                                      if (vErrors === null) {
                                        vErrors = [err26];
                                      } else {
                                        vErrors.push(err26);
                                      }
                                      errors++;
                                    } else {
                                      if (func2(data8) < 1) {
                                        const err27 = { instancePath: instancePath + "/errorCode", schemaPath: "#/properties/errorCode/anyOf/0/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                                        if (vErrors === null) {
                                          vErrors = [err27];
                                        } else {
                                          vErrors.push(err27);
                                        }
                                        errors++;
                                      }
                                    }
                                  } else {
                                    const err28 = { instancePath: instancePath + "/errorCode", schemaPath: "#/properties/errorCode/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                                    if (vErrors === null) {
                                      vErrors = [err28];
                                    } else {
                                      vErrors.push(err28);
                                    }
                                    errors++;
                                  }
                                }
                                var _valid3 = _errs42 === errors;
                                valid4 = valid4 || _valid3;
                                if (!valid4) {
                                  const _errs44 = errors;
                                  if (data8 !== null) {
                                    const err29 = { instancePath: instancePath + "/errorCode", schemaPath: "#/properties/errorCode/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                                    if (vErrors === null) {
                                      vErrors = [err29];
                                    } else {
                                      vErrors.push(err29);
                                    }
                                    errors++;
                                  }
                                  var _valid3 = _errs44 === errors;
                                  valid4 = valid4 || _valid3;
                                }
                                if (!valid4) {
                                  const err30 = { instancePath: instancePath + "/errorCode", schemaPath: "#/properties/errorCode/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                                  if (vErrors === null) {
                                    vErrors = [err30];
                                  } else {
                                    vErrors.push(err30);
                                  }
                                  errors++;
                                  validate20.errors = vErrors;
                                  return false;
                                } else {
                                  errors = _errs41;
                                  if (vErrors !== null) {
                                    if (_errs41) {
                                      vErrors.length = _errs41;
                                    } else {
                                      vErrors = null;
                                    }
                                  }
                                }
                                var valid0 = _errs40 === errors;
                              } else {
                                var valid0 = true;
                              }
                              if (valid0) {
                                if (data.createdAt !== void 0) {
                                  let data9 = data.createdAt;
                                  const _errs46 = errors;
                                  if (errors === _errs46) {
                                    if (errors === _errs46) {
                                      if (typeof data9 === "string") {
                                        if (func2(data9) > 30) {
                                          validate20.errors = [{ instancePath: instancePath + "/createdAt", schemaPath: "#/properties/createdAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                          return false;
                                        } else {
                                          if (!pattern0.test(data9)) {
                                            validate20.errors = [{ instancePath: instancePath + "/createdAt", schemaPath: "#/properties/createdAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                            return false;
                                          } else {
                                            if (!formats4.validate(data9)) {
                                              validate20.errors = [{ instancePath: instancePath + "/createdAt", schemaPath: "#/properties/createdAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                              return false;
                                            }
                                          }
                                        }
                                      } else {
                                        validate20.errors = [{ instancePath: instancePath + "/createdAt", schemaPath: "#/properties/createdAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                        return false;
                                      }
                                    }
                                  }
                                  var valid0 = _errs46 === errors;
                                } else {
                                  var valid0 = true;
                                }
                                if (valid0) {
                                  if (data.updatedAt !== void 0) {
                                    let data10 = data.updatedAt;
                                    const _errs48 = errors;
                                    if (errors === _errs48) {
                                      if (errors === _errs48) {
                                        if (typeof data10 === "string") {
                                          if (func2(data10) > 30) {
                                            validate20.errors = [{ instancePath: instancePath + "/updatedAt", schemaPath: "#/properties/updatedAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                            return false;
                                          } else {
                                            if (!pattern0.test(data10)) {
                                              validate20.errors = [{ instancePath: instancePath + "/updatedAt", schemaPath: "#/properties/updatedAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                              return false;
                                            } else {
                                              if (!formats4.validate(data10)) {
                                                validate20.errors = [{ instancePath: instancePath + "/updatedAt", schemaPath: "#/properties/updatedAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                                return false;
                                              }
                                            }
                                          }
                                        } else {
                                          validate20.errors = [{ instancePath: instancePath + "/updatedAt", schemaPath: "#/properties/updatedAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                          return false;
                                        }
                                      }
                                    }
                                    var valid0 = _errs48 === errors;
                                  } else {
                                    var valid0 = true;
                                  }
                                  if (valid0) {
                                    if (data.expiresAt !== void 0) {
                                      let data11 = data.expiresAt;
                                      const _errs50 = errors;
                                      if (errors === _errs50) {
                                        if (errors === _errs50) {
                                          if (typeof data11 === "string") {
                                            if (func2(data11) > 30) {
                                              validate20.errors = [{ instancePath: instancePath + "/expiresAt", schemaPath: "#/properties/expiresAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                              return false;
                                            } else {
                                              if (!pattern0.test(data11)) {
                                                validate20.errors = [{ instancePath: instancePath + "/expiresAt", schemaPath: "#/properties/expiresAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                                return false;
                                              } else {
                                                if (!formats4.validate(data11)) {
                                                  validate20.errors = [{ instancePath: instancePath + "/expiresAt", schemaPath: "#/properties/expiresAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                                  return false;
                                                }
                                              }
                                            }
                                          } else {
                                            validate20.errors = [{ instancePath: instancePath + "/expiresAt", schemaPath: "#/properties/expiresAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                            return false;
                                          }
                                        }
                                      }
                                      var valid0 = _errs50 === errors;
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
              }
            }
          }
        } else {
          validate20.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate20.errors = vErrors;
      return errors === 0;
    }
    exports.DataTaskCreateInput = validate21;
    function validate21(data, { instancePath = "", parentData, parentDataProperty, rootData = data } = {}) {
      let vErrors = null;
      let errors = 0;
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          let missing0;
          if (data.operationId === void 0 && (missing0 = "operationId") || data.kind === void 0 && (missing0 = "kind") || data.childId === void 0 && (missing0 = "childId") || data.confirmation === void 0 && (missing0 = "confirmation")) {
            validate21.errors = [{ instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: missing0 }, message: "must have required property '" + missing0 + "'" }];
            return false;
          } else {
            const _errs1 = errors;
            for (const key0 in data) {
              if (!(key0 === "operationId" || key0 === "kind" || key0 === "childId" || key0 === "confirmation")) {
                validate21.errors = [{ instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" }];
                return false;
                break;
              }
            }
            if (_errs1 === errors) {
              if (data.operationId !== void 0) {
                let data0 = data.operationId;
                const _errs2 = errors;
                if (errors === _errs2) {
                  if (errors === _errs2) {
                    if (typeof data0 === "string") {
                      if (func2(data0) > 36) {
                        validate21.errors = [{ instancePath: instancePath + "/operationId", schemaPath: "#/properties/operationId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                        return false;
                      } else {
                        if (func2(data0) < 36) {
                          validate21.errors = [{ instancePath: instancePath + "/operationId", schemaPath: "#/properties/operationId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                          return false;
                        } else {
                          if (!formats0.test(data0)) {
                            validate21.errors = [{ instancePath: instancePath + "/operationId", schemaPath: "#/properties/operationId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                            return false;
                          }
                        }
                      }
                    } else {
                      validate21.errors = [{ instancePath: instancePath + "/operationId", schemaPath: "#/properties/operationId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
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
                  if ("childDeletion" !== data1) {
                    const err1 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/0/const", keyword: "const", params: { allowedValue: "childDeletion" }, message: "must be equal to constant" };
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
                    if ("adultDeletion" !== data1) {
                      const err3 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/1/const", keyword: "const", params: { allowedValue: "adultDeletion" }, message: "must be equal to constant" };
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
                      if ("familyDeletion" !== data1) {
                        const err5 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/2/const", keyword: "const", params: { allowedValue: "familyDeletion" }, message: "must be equal to constant" };
                        if (vErrors === null) {
                          vErrors = [err5];
                        } else {
                          vErrors.push(err5);
                        }
                        errors++;
                      }
                      var _valid0 = _errs10 === errors;
                      valid1 = valid1 || _valid0;
                      if (!valid1) {
                        const _errs12 = errors;
                        if (typeof data1 !== "string") {
                          const err6 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/3/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                          if (vErrors === null) {
                            vErrors = [err6];
                          } else {
                            vErrors.push(err6);
                          }
                          errors++;
                        }
                        if ("export" !== data1) {
                          const err7 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf/3/const", keyword: "const", params: { allowedValue: "export" }, message: "must be equal to constant" };
                          if (vErrors === null) {
                            vErrors = [err7];
                          } else {
                            vErrors.push(err7);
                          }
                          errors++;
                        }
                        var _valid0 = _errs12 === errors;
                        valid1 = valid1 || _valid0;
                      }
                    }
                  }
                  if (!valid1) {
                    const err8 = { instancePath: instancePath + "/kind", schemaPath: "#/properties/kind/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                    if (vErrors === null) {
                      vErrors = [err8];
                    } else {
                      vErrors.push(err8);
                    }
                    errors++;
                    validate21.errors = vErrors;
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
                  if (data.childId !== void 0) {
                    let data2 = data.childId;
                    const _errs14 = errors;
                    const _errs15 = errors;
                    let valid2 = false;
                    const _errs16 = errors;
                    if (errors === _errs16) {
                      if (errors === _errs16) {
                        if (typeof data2 === "string") {
                          if (func2(data2) > 36) {
                            const err9 = { instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" };
                            if (vErrors === null) {
                              vErrors = [err9];
                            } else {
                              vErrors.push(err9);
                            }
                            errors++;
                          } else {
                            if (func2(data2) < 36) {
                              const err10 = { instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/anyOf/0/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" };
                              if (vErrors === null) {
                                vErrors = [err10];
                              } else {
                                vErrors.push(err10);
                              }
                              errors++;
                            } else {
                              if (!formats0.test(data2)) {
                                const err11 = { instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/anyOf/0/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
                                if (vErrors === null) {
                                  vErrors = [err11];
                                } else {
                                  vErrors.push(err11);
                                }
                                errors++;
                              }
                            }
                          }
                        } else {
                          const err12 = { instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                          if (vErrors === null) {
                            vErrors = [err12];
                          } else {
                            vErrors.push(err12);
                          }
                          errors++;
                        }
                      }
                    }
                    var _valid1 = _errs16 === errors;
                    valid2 = valid2 || _valid1;
                    if (!valid2) {
                      const _errs18 = errors;
                      if (data2 !== null) {
                        const err13 = { instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                        if (vErrors === null) {
                          vErrors = [err13];
                        } else {
                          vErrors.push(err13);
                        }
                        errors++;
                      }
                      var _valid1 = _errs18 === errors;
                      valid2 = valid2 || _valid1;
                    }
                    if (!valid2) {
                      const err14 = { instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                      if (vErrors === null) {
                        vErrors = [err14];
                      } else {
                        vErrors.push(err14);
                      }
                      errors++;
                      validate21.errors = vErrors;
                      return false;
                    } else {
                      errors = _errs15;
                      if (vErrors !== null) {
                        if (_errs15) {
                          vErrors.length = _errs15;
                        } else {
                          vErrors = null;
                        }
                      }
                    }
                    var valid0 = _errs14 === errors;
                  } else {
                    var valid0 = true;
                  }
                  if (valid0) {
                    if (data.confirmation !== void 0) {
                      let data3 = data.confirmation;
                      const _errs20 = errors;
                      if (typeof data3 !== "boolean") {
                        validate21.errors = [{ instancePath: instancePath + "/confirmation", schemaPath: "#/properties/confirmation/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" }];
                        return false;
                      }
                      if (true !== data3) {
                        validate21.errors = [{ instancePath: instancePath + "/confirmation", schemaPath: "#/properties/confirmation/const", keyword: "const", params: { allowedValue: true }, message: "must be equal to constant" }];
                        return false;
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
          validate21.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate21.errors = vErrors;
      return errors === 0;
    }
    exports.FamilyExport = validate22;
    var schema23 = { "type": "object", "required": ["id", "familyId", "childId", "schemaVersion", "status", "createdAt", "downloadExpiresAt", "expiresAt", "sha256"], "properties": { "id": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "familyId": { "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, "childId": { "anyOf": [{ "type": "string", "format": "uuid", "minLength": 36, "maxLength": 36 }, { "type": "null" }] }, "schemaVersion": { "type": "number", "const": 1 }, "status": { "anyOf": [{ "type": "string", "const": "ready" }, { "type": "string", "const": "expired" }, { "type": "string", "const": "deleted" }] }, "createdAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, "downloadExpiresAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, "expiresAt": { "type": "string", "format": "date-time", "pattern": "Z$", "maxLength": 30 }, "sha256": { "type": "string", "minLength": 64, "maxLength": 64, "pattern": "^[0-9a-f]{64}$" } }, "additionalProperties": false };
    var pattern25 = new RegExp("^[0-9a-f]{64}$", "u");
    function validate22(data, { instancePath = "", parentData, parentDataProperty, rootData = data } = {}) {
      let vErrors = null;
      let errors = 0;
      if (errors === 0) {
        if (data && typeof data == "object" && !Array.isArray(data)) {
          let missing0;
          if (data.id === void 0 && (missing0 = "id") || data.familyId === void 0 && (missing0 = "familyId") || data.childId === void 0 && (missing0 = "childId") || data.schemaVersion === void 0 && (missing0 = "schemaVersion") || data.status === void 0 && (missing0 = "status") || data.createdAt === void 0 && (missing0 = "createdAt") || data.downloadExpiresAt === void 0 && (missing0 = "downloadExpiresAt") || data.expiresAt === void 0 && (missing0 = "expiresAt") || data.sha256 === void 0 && (missing0 = "sha256")) {
            validate22.errors = [{ instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: missing0 }, message: "must have required property '" + missing0 + "'" }];
            return false;
          } else {
            const _errs1 = errors;
            for (const key0 in data) {
              if (!func7.call(schema23.properties, key0)) {
                validate22.errors = [{ instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" }];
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
                        validate22.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                        return false;
                      } else {
                        if (func2(data0) < 36) {
                          validate22.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                          return false;
                        } else {
                          if (!formats0.test(data0)) {
                            validate22.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                            return false;
                          }
                        }
                      }
                    } else {
                      validate22.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                      return false;
                    }
                  }
                }
                var valid0 = _errs2 === errors;
              } else {
                var valid0 = true;
              }
              if (valid0) {
                if (data.familyId !== void 0) {
                  let data1 = data.familyId;
                  const _errs4 = errors;
                  if (errors === _errs4) {
                    if (errors === _errs4) {
                      if (typeof data1 === "string") {
                        if (func2(data1) > 36) {
                          validate22.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" }];
                          return false;
                        } else {
                          if (func2(data1) < 36) {
                            validate22.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" }];
                            return false;
                          } else {
                            if (!formats0.test(data1)) {
                              validate22.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' }];
                              return false;
                            }
                          }
                        }
                      } else {
                        validate22.errors = [{ instancePath: instancePath + "/familyId", schemaPath: "#/properties/familyId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                        return false;
                      }
                    }
                  }
                  var valid0 = _errs4 === errors;
                } else {
                  var valid0 = true;
                }
                if (valid0) {
                  if (data.childId !== void 0) {
                    let data2 = data.childId;
                    const _errs6 = errors;
                    const _errs7 = errors;
                    let valid1 = false;
                    const _errs8 = errors;
                    if (errors === _errs8) {
                      if (errors === _errs8) {
                        if (typeof data2 === "string") {
                          if (func2(data2) > 36) {
                            const err0 = { instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/anyOf/0/maxLength", keyword: "maxLength", params: { limit: 36 }, message: "must NOT have more than 36 characters" };
                            if (vErrors === null) {
                              vErrors = [err0];
                            } else {
                              vErrors.push(err0);
                            }
                            errors++;
                          } else {
                            if (func2(data2) < 36) {
                              const err1 = { instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/anyOf/0/minLength", keyword: "minLength", params: { limit: 36 }, message: "must NOT have fewer than 36 characters" };
                              if (vErrors === null) {
                                vErrors = [err1];
                              } else {
                                vErrors.push(err1);
                              }
                              errors++;
                            } else {
                              if (!formats0.test(data2)) {
                                const err2 = { instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/anyOf/0/format", keyword: "format", params: { format: "uuid" }, message: 'must match format "uuid"' };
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
                          const err3 = { instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                          if (vErrors === null) {
                            vErrors = [err3];
                          } else {
                            vErrors.push(err3);
                          }
                          errors++;
                        }
                      }
                    }
                    var _valid0 = _errs8 === errors;
                    valid1 = valid1 || _valid0;
                    if (!valid1) {
                      const _errs10 = errors;
                      if (data2 !== null) {
                        const err4 = { instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/anyOf/1/type", keyword: "type", params: { type: "null" }, message: "must be null" };
                        if (vErrors === null) {
                          vErrors = [err4];
                        } else {
                          vErrors.push(err4);
                        }
                        errors++;
                      }
                      var _valid0 = _errs10 === errors;
                      valid1 = valid1 || _valid0;
                    }
                    if (!valid1) {
                      const err5 = { instancePath: instancePath + "/childId", schemaPath: "#/properties/childId/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                      if (vErrors === null) {
                        vErrors = [err5];
                      } else {
                        vErrors.push(err5);
                      }
                      errors++;
                      validate22.errors = vErrors;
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
                  if (valid0) {
                    if (data.schemaVersion !== void 0) {
                      let data3 = data.schemaVersion;
                      const _errs12 = errors;
                      if (!(typeof data3 == "number" && isFinite(data3))) {
                        validate22.errors = [{ instancePath: instancePath + "/schemaVersion", schemaPath: "#/properties/schemaVersion/type", keyword: "type", params: { type: "number" }, message: "must be number" }];
                        return false;
                      }
                      if (1 !== data3) {
                        validate22.errors = [{ instancePath: instancePath + "/schemaVersion", schemaPath: "#/properties/schemaVersion/const", keyword: "const", params: { allowedValue: 1 }, message: "must be equal to constant" }];
                        return false;
                      }
                      var valid0 = _errs12 === errors;
                    } else {
                      var valid0 = true;
                    }
                    if (valid0) {
                      if (data.status !== void 0) {
                        let data4 = data.status;
                        const _errs14 = errors;
                        const _errs15 = errors;
                        let valid2 = false;
                        const _errs16 = errors;
                        if (typeof data4 !== "string") {
                          const err6 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                          if (vErrors === null) {
                            vErrors = [err6];
                          } else {
                            vErrors.push(err6);
                          }
                          errors++;
                        }
                        if ("ready" !== data4) {
                          const err7 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/0/const", keyword: "const", params: { allowedValue: "ready" }, message: "must be equal to constant" };
                          if (vErrors === null) {
                            vErrors = [err7];
                          } else {
                            vErrors.push(err7);
                          }
                          errors++;
                        }
                        var _valid1 = _errs16 === errors;
                        valid2 = valid2 || _valid1;
                        if (!valid2) {
                          const _errs18 = errors;
                          if (typeof data4 !== "string") {
                            const err8 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/1/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                            if (vErrors === null) {
                              vErrors = [err8];
                            } else {
                              vErrors.push(err8);
                            }
                            errors++;
                          }
                          if ("expired" !== data4) {
                            const err9 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/1/const", keyword: "const", params: { allowedValue: "expired" }, message: "must be equal to constant" };
                            if (vErrors === null) {
                              vErrors = [err9];
                            } else {
                              vErrors.push(err9);
                            }
                            errors++;
                          }
                          var _valid1 = _errs18 === errors;
                          valid2 = valid2 || _valid1;
                          if (!valid2) {
                            const _errs20 = errors;
                            if (typeof data4 !== "string") {
                              const err10 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/2/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                              if (vErrors === null) {
                                vErrors = [err10];
                              } else {
                                vErrors.push(err10);
                              }
                              errors++;
                            }
                            if ("deleted" !== data4) {
                              const err11 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf/2/const", keyword: "const", params: { allowedValue: "deleted" }, message: "must be equal to constant" };
                              if (vErrors === null) {
                                vErrors = [err11];
                              } else {
                                vErrors.push(err11);
                              }
                              errors++;
                            }
                            var _valid1 = _errs20 === errors;
                            valid2 = valid2 || _valid1;
                          }
                        }
                        if (!valid2) {
                          const err12 = { instancePath: instancePath + "/status", schemaPath: "#/properties/status/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
                          if (vErrors === null) {
                            vErrors = [err12];
                          } else {
                            vErrors.push(err12);
                          }
                          errors++;
                          validate22.errors = vErrors;
                          return false;
                        } else {
                          errors = _errs15;
                          if (vErrors !== null) {
                            if (_errs15) {
                              vErrors.length = _errs15;
                            } else {
                              vErrors = null;
                            }
                          }
                        }
                        var valid0 = _errs14 === errors;
                      } else {
                        var valid0 = true;
                      }
                      if (valid0) {
                        if (data.createdAt !== void 0) {
                          let data5 = data.createdAt;
                          const _errs22 = errors;
                          if (errors === _errs22) {
                            if (errors === _errs22) {
                              if (typeof data5 === "string") {
                                if (func2(data5) > 30) {
                                  validate22.errors = [{ instancePath: instancePath + "/createdAt", schemaPath: "#/properties/createdAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                  return false;
                                } else {
                                  if (!pattern0.test(data5)) {
                                    validate22.errors = [{ instancePath: instancePath + "/createdAt", schemaPath: "#/properties/createdAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                    return false;
                                  } else {
                                    if (!formats4.validate(data5)) {
                                      validate22.errors = [{ instancePath: instancePath + "/createdAt", schemaPath: "#/properties/createdAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                      return false;
                                    }
                                  }
                                }
                              } else {
                                validate22.errors = [{ instancePath: instancePath + "/createdAt", schemaPath: "#/properties/createdAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                return false;
                              }
                            }
                          }
                          var valid0 = _errs22 === errors;
                        } else {
                          var valid0 = true;
                        }
                        if (valid0) {
                          if (data.downloadExpiresAt !== void 0) {
                            let data6 = data.downloadExpiresAt;
                            const _errs24 = errors;
                            if (errors === _errs24) {
                              if (errors === _errs24) {
                                if (typeof data6 === "string") {
                                  if (func2(data6) > 30) {
                                    validate22.errors = [{ instancePath: instancePath + "/downloadExpiresAt", schemaPath: "#/properties/downloadExpiresAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                    return false;
                                  } else {
                                    if (!pattern0.test(data6)) {
                                      validate22.errors = [{ instancePath: instancePath + "/downloadExpiresAt", schemaPath: "#/properties/downloadExpiresAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                      return false;
                                    } else {
                                      if (!formats4.validate(data6)) {
                                        validate22.errors = [{ instancePath: instancePath + "/downloadExpiresAt", schemaPath: "#/properties/downloadExpiresAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                        return false;
                                      }
                                    }
                                  }
                                } else {
                                  validate22.errors = [{ instancePath: instancePath + "/downloadExpiresAt", schemaPath: "#/properties/downloadExpiresAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                  return false;
                                }
                              }
                            }
                            var valid0 = _errs24 === errors;
                          } else {
                            var valid0 = true;
                          }
                          if (valid0) {
                            if (data.expiresAt !== void 0) {
                              let data7 = data.expiresAt;
                              const _errs26 = errors;
                              if (errors === _errs26) {
                                if (errors === _errs26) {
                                  if (typeof data7 === "string") {
                                    if (func2(data7) > 30) {
                                      validate22.errors = [{ instancePath: instancePath + "/expiresAt", schemaPath: "#/properties/expiresAt/maxLength", keyword: "maxLength", params: { limit: 30 }, message: "must NOT have more than 30 characters" }];
                                      return false;
                                    } else {
                                      if (!pattern0.test(data7)) {
                                        validate22.errors = [{ instancePath: instancePath + "/expiresAt", schemaPath: "#/properties/expiresAt/pattern", keyword: "pattern", params: { pattern: "Z$" }, message: 'must match pattern "Z$"' }];
                                        return false;
                                      } else {
                                        if (!formats4.validate(data7)) {
                                          validate22.errors = [{ instancePath: instancePath + "/expiresAt", schemaPath: "#/properties/expiresAt/format", keyword: "format", params: { format: "date-time" }, message: 'must match format "date-time"' }];
                                          return false;
                                        }
                                      }
                                    }
                                  } else {
                                    validate22.errors = [{ instancePath: instancePath + "/expiresAt", schemaPath: "#/properties/expiresAt/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                    return false;
                                  }
                                }
                              }
                              var valid0 = _errs26 === errors;
                            } else {
                              var valid0 = true;
                            }
                            if (valid0) {
                              if (data.sha256 !== void 0) {
                                let data8 = data.sha256;
                                const _errs28 = errors;
                                if (errors === _errs28) {
                                  if (typeof data8 === "string") {
                                    if (func2(data8) > 64) {
                                      validate22.errors = [{ instancePath: instancePath + "/sha256", schemaPath: "#/properties/sha256/maxLength", keyword: "maxLength", params: { limit: 64 }, message: "must NOT have more than 64 characters" }];
                                      return false;
                                    } else {
                                      if (func2(data8) < 64) {
                                        validate22.errors = [{ instancePath: instancePath + "/sha256", schemaPath: "#/properties/sha256/minLength", keyword: "minLength", params: { limit: 64 }, message: "must NOT have fewer than 64 characters" }];
                                        return false;
                                      } else {
                                        if (!pattern25.test(data8)) {
                                          validate22.errors = [{ instancePath: instancePath + "/sha256", schemaPath: "#/properties/sha256/pattern", keyword: "pattern", params: { pattern: "^[0-9a-f]{64}$" }, message: 'must match pattern "^[0-9a-f]{64}$"' }];
                                          return false;
                                        }
                                      }
                                    }
                                  } else {
                                    validate22.errors = [{ instancePath: instancePath + "/sha256", schemaPath: "#/properties/sha256/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                    return false;
                                  }
                                }
                                var valid0 = _errs28 === errors;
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
          validate22.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
          return false;
        }
      }
      validate22.errors = vErrors;
      return errors === 0;
    }
  }
});
export default require_validators();
