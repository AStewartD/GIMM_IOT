// Wiring: HC-SR04 VCC->5V, GND->GND, TRIG->D9, ECHO->D10
//         Photoresistor: 5V -> photoresistor -> A0 -> 10k resistor -> GND
//         DHT11 module: S->D2, middle pin->5V, - ->GND (follow the labels printed on your module)
// Library: "DHT sensor library" by Adafruit (Library Manager; install its dependency too)
#include <WiFiS3.h>
#include <DHT.h>
#include "arduino_secrets.h"

const int TRIG_PIN = 9, ECHO_PIN = 10, LIGHT_PIN = A0, DHT_PIN = 2;
const char* TIME_OF_DAY = "morning";   // morning, afternoon, evening or night (match the real time)
const float DETECT_CM = 100.0;          // closer than this = something on the trail
const unsigned long INTERVAL_MS = 3000;
WiFiSSLClient client;
DHT dht(DHT_PIN, DHT11);
float temp = NAN, humidity = NAN;   // last good DHT11 readings

float readDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  long us = pulseIn(ECHO_PIN, HIGH, 30000);
  return us == 0 ? 400.0 : us * 0.0343 / 2;   // no echo = nothing in range
}

void connectWifi() {
  while (WiFi.status() != WL_CONNECTED) {
    Serial.println("Connecting to Wi-Fi...");
    WiFi.begin(WIFI_SSID, WIFI_PASS);
    delay(5000);
  }
  Serial.println("Wi-Fi connected");
}

void postReading(float distanceCm, int light) {
  int detected = distanceCm < DETECT_CM ? 1 : 0;
  String body = String("{\"time_of_day\":\"") + TIME_OF_DAY +
                "\",\"distance_cm\":" + String(distanceCm, 1) +
                ",\"light_level\":" + String(light) +
                ",\"temp\":" + String(temp, 1) +
                ",\"humidity\":" + String(humidity, 1) +
                ",\"is_detected\":" + String(detected) + "}";
  if (!client.connect(SERVER_HOST, 443)) { Serial.println("Server connection failed"); return; }
  client.println("POST /api/readings HTTP/1.1");
  client.print("Host: "); client.println(SERVER_HOST);
  client.println("Content-Type: application/json");
  client.print("x-api-key: "); client.println(API_KEY);
  client.print("Content-Length: "); client.println(body.length());
  client.println("Connection: close");
  client.println();
  client.print(body);
  unsigned long start = millis();
  while (!client.available() && millis() - start < 8000) delay(10);
  Serial.println(client.readStringUntil('\n'));   // expect: HTTP/1.1 201 Created
  client.stop();
}

void setup() {
  Serial.begin(9600);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  dht.begin();
  connectWifi();
}

void loop() {
  connectWifi();
  float distanceCm = readDistanceCm();
  int light = analogRead(LIGHT_PIN);   // 0 (dark) to 1023 (bright)
  float t = dht.readTemperature(), h = dht.readHumidity();   // NaN if the read fails
  if (!isnan(t) && !isnan(h)) { temp = t; humidity = h; }
  if (isnan(temp)) { Serial.println("Waiting for a DHT11 reading..."); delay(INTERVAL_MS); return; }
  Serial.print(distanceCm); Serial.print(" cm, light "); Serial.println(light);
  postReading(distanceCm, light);
  delay(INTERVAL_MS);
}
