const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SCRIPT_PATH = path.resolve(__dirname, '..', '..', 'script.js');
const SOURCE = fs.readFileSync(SCRIPT_PATH, 'utf8');
const START_MARKER = '(function configurarArmazenamentoCheck(escopo) {';
const END_MARKER = '})(window);';
const start = SOURCE.indexOf(START_MARKER);
const end = SOURCE.indexOf(END_MARKER, start + START_MARKER.length);

assert.notEqual(start, -1, 'bloco CheckData não encontrado em script.js');
assert.notEqual(end, -1, 'fim do bloco CheckData não encontrado em script.js');

const CHECK_DATA_SOURCE = SOURCE.slice(start, end + END_MARKER.length);

class TestCustomEvent {
    constructor(type, options = {}) {
        this.type = type;
        this.detail = options.detail;
    }
}

function createCheckDataEnvironment(options = {}) {
    const store = new Map();
    const events = [];
    const operations = [];
    let id = 0;

    const windowMock = {
        localStorage: {
            getItem(key) {
                return store.has(key) ? store.get(key) : null;
            },
            setItem(key, value) {
                if (options.beforeSetItem) options.beforeSetItem(key, value);
                const storedValue = String(value);
                operations.push({
                    type: 'setItem',
                    key,
                    value: storedValue
                });
                store.set(key, storedValue);
            },
            removeItem(key) {
                operations.push({ type: 'removeItem', key });
                store.delete(key);
            }
        },
        crypto: {
            randomUUID() {
                id += 1;
                return `check-test-${id}`;
            }
        },
        dispatchEvent(event) {
            events.push(event);
            return true;
        }
    };

    const context = {
        window: windowMock,
        CustomEvent: TestCustomEvent,
        console,
        Date: options.Date || Date,
        Math,
        JSON,
        Object,
        Array,
        Number,
        String,
        RegExp,
        Error
    };

    vm.runInNewContext(CHECK_DATA_SOURCE, context, {
        filename: 'script.js — CheckData',
        timeout: 1000
    });

    function snapshotStorage() {
        return Array.from(store.entries()).map(function (entry) {
            return [entry[0], entry[1]];
        });
    }

    return {
        CheckData: windowMock.CheckData,
        store,
        events,
        operations,
        snapshotStorage
    };
}

module.exports = { createCheckDataEnvironment };
