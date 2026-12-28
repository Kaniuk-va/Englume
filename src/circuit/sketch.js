import { parts } from './catalog.js';

export const starterSketch = `// Hold PB1 to pause the fan.
#ifdef ESP32
const int button = 4;
const int fan = 25;
#else
const int button = 2;
const int fan = A0;
#endif

void setup() {
    pinMode(button, INPUT_PULLUP);
    pinMode(fan, OUTPUT);
    pinMode(LED_BUILTIN, OUTPUT);
}

void loop() {
    bool running = digitalRead(button) == HIGH;
    digitalWrite(fan, running);
    digitalWrite(LED_BUILTIN, running);
    delay(20);
}
`;

function header(type) {
    const esp = type === 'esp32';
    const analog = esp ? [36, 39, 34, 35, 32, 33] : [14, 15, 16, 17, 18, 19];
    return `
#include <stdint.h>
#include <stdbool.h>
#include <stdio.h>
#include <math.h>
typedef uint8_t byte;
typedef bool boolean;
enum { LOW=0, HIGH=1, INPUT=0, OUTPUT=1, INPUT_PULLUP=2, INPUT_PULLDOWN=3 };
enum { LED_BUILTIN=${parts[type].builtin}, ${analog.map((n, i) => 'A' + i + '=' + n).join(', ')} };
#define ${esp ? 'ESP32' : 'ARDUINO'} 1

#define PIN_API(name) __attribute__((import_module("circuit"), import_name(name)))
PIN_API("mode") void pinMode(int pin, int mode);
PIN_API("digitalWrite") void digitalWrite(int pin, int level);
PIN_API("digitalRead") int digitalRead(int pin);
PIN_API("analogWrite") void analogWrite(int pin, int duty);
PIN_API("analogRead") int analogRead(int pin);
PIN_API("millis") unsigned long millis(void);
PIN_API("delay") void delay(unsigned long ms);

__attribute__((unused)) static inline long map(long x, long a, long b, long c, long d) {
    return (x-a)*(d-c)/(b-a)+c;
}
#ifdef __cplusplus
class Servo {
    int pin = -1;
public:
    int attach(int p) { pin = p; pinMode(p, OUTPUT); return 1; }
    void write(int angle) { if(pin >= 0) analogWrite(pin, (angle < 0 ? 0 : angle > 180 ? 180 : angle) * 255 / 180); }
    void detach() { if(pin >= 0) pinMode(pin, INPUT); pin = -1; }
};
struct SerialPort {
    void begin(unsigned long) {}
    void print(const char* v) { printf("%s", v); }
    void print(double v) { printf("%.2f", v); }
    void print(float v) { print((double)v); }
    void print(char v) { putchar(v); }
    template<class T> void print(T v) { printf("%lld", (long long)v); }
    void println() { putchar('\\n'); fflush(stdout); }
    template<class T> void println(T v) { print(v); println(); }
};
[[maybe_unused]] static SerialPort Serial;
#endif
`;
}

export function compilerJob(source, type) {
    const sketch =
        type && !/\b(?:int|void)\s+main\s*\(/.test(source.replace(/\/\/[^\n]*|\/\*[^]*?\*\//g, ''));
    const options = sketch
        ? {
              fileName: 'main.cpp',
              flags: ['-std=c++17', '-fno-exceptions', '-mexec-model=reactor', '-Wall'],
          }
        : { fileName: 'main.c', flags: ['--driver-mode=gcc', '-std=c11', '-Wall'] };
    if (!type) return { ...options, source };
    const code = source.replace(/^\s*#\s*include\s*[<"](?:Arduino|Servo)\.h[>"].*$/gm, (line) =>
        line.replace(/[^\n]/g, ''),
    );
    const wrapper = sketch
        ? `
#line 1 "sketch"
extern "C" __attribute__((export_name("begin"))) void beginSketch() { setup(); }
extern "C" __attribute__((export_name("tick"))) void tickSketch() { loop(); }
`
        : '';
    return { ...options, source: header(type) + '\n#line 1 "main.c"\n' + code + '\n' + wrapper };
}
