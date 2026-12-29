#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/.."
out="$(mktemp -d)"
trap 'rm -rf "$out"' EXIT
java -m jdk.compiler/com.sun.tools.javac.Main -d "$out" app/src/main/java/com/era/today/Planner.java app/src/main/java/com/era/today/ReminderTime.java tests/PlannerTest.java
java -cp "$out" com.era.today.PlannerTest
