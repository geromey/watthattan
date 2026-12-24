#!/usr/bin/env python3
"""Listens to a smart trainer over Bluetooth on Linux (BlueZ, dbus and gi modules).

kickr_ble.py ADDRESS list                     lists the services
kickr_ble.py ADDRESS listen SECONDS [UUID...] prints notifications that change
kickr_ble.py ADDRESS grade PERCENT            takes control, sends the slope, then returns to 0%
Option --rideon: sends the Zwift protocol greeting, required by some buttons.
"""
import struct, sys, time
import dbus, dbus.mainloop.glib
from gi.repository import GLib

args = [a for a in sys.argv[1:] if a != "--rideon"]
rideon = "--rideon" in sys.argv
address, mode = args[0], args[1]
seconds = float(args[2]) if mode == "listen" else 0
only = [u.lower() for u in args[3:]]

dbus.mainloop.glib.DBusGMainLoop(set_as_default=True)
bus, loop = dbus.SystemBus(), GLib.MainLoop()
context = loop.get_context()
manager = dbus.Interface(bus.get_object("org.bluez", "/"), "org.freedesktop.DBus.ObjectManager")
adapter = dbus.Interface(bus.get_object("org.bluez", "/org/bluez/hci0"), "org.bluez.Adapter1")
path = "/org/bluez/hci0/dev_" + address.replace(":", "_")


def pump(duration, until=lambda: False):
    end = time.time() + duration
    while time.time() < end and not until():
        while context.pending():
            context.iteration(False)
        time.sleep(0.02)
    return until()


def short(uuid):
    return uuid[4:8] if uuid.endswith("-0000-1000-8000-00805f9b34fb") and uuid.startswith("0000") else uuid


def objects():
    return manager.GetManagedObjects()


if path not in objects():
    adapter.SetDiscoveryFilter({"Transport": "le"})
    adapter.StartDiscovery()
    found = pump(15, lambda: path in objects())
    adapter.StopDiscovery()
    if not found:
        sys.exit("bike not found over Bluetooth")

device = dbus.Interface(bus.get_object("org.bluez", path), "org.bluez.Device1")
props = dbus.Interface(bus.get_object("org.bluez", path), "org.freedesktop.DBus.Properties")
start, last, state = time.time(), {}, {}
try:
    for attempt in range(3):  # the first connection sometimes fails
        try:
            device.Connect(timeout=20)
            break
        except dbus.DBusException as e:
            if attempt == 2:
                sys.exit(f"cannot connect: {e.get_dbus_message()}")
            pump(2)
    if not pump(15, lambda: bool(props.Get("org.bluez.Device1", "ServicesResolved"))):
        sys.exit("services not received")
    tree = objects()
    chars = {p: i["org.bluez.GattCharacteristic1"] for p, i in tree.items() if p.startswith(path) and "org.bluez.GattCharacteristic1" in i}
    print("connected", props.Get("org.bluez.Device1", "Name"), flush=True)
    if mode == "list":
        for p, i in sorted(tree.items()):
            if p.startswith(path) and "org.bluez.GattService1" in i:
                print("service", short(str(i["org.bluez.GattService1"]["UUID"])))
                for c, v in sorted(chars.items()):
                    if v["Service"] == p:
                        print("   ", short(str(v["UUID"])), "+".join(map(str, v["Flags"])))
    elif mode == "grade":
        control = next(c for c, v in chars.items() if short(str(v["UUID"])) == "2ad9")
        gatt = dbus.Interface(bus.get_object("org.bluez", control), "org.bluez.GattCharacteristic1")
        answers = []

        def answer(_, values, __, path=None):
            if path == control and "Value" in values:
                answers.append(bytes(values["Value"]))

        bus.add_signal_receiver(answer, "PropertiesChanged", "org.freedesktop.DBus.Properties", path_keyword="path")
        gatt.StartNotify()
        pump(1)
        grade = lambda x: b"\x11" + struct.pack("<hhBB", 0, round(x * 100), 50, 24)
        for label, data in (("control", b"\x00"), ("start", b"\x07"), (f"slope {args[2]}%", grade(float(args[2]))), ("slope 0%", grade(0))):
            answers.clear()
            gatt.WriteValue(dbus.ByteArray(data), {"type": "request"})
            pump(3, lambda: bool(answers))
            print(f"{label}: sent {data.hex(' ')} -> reply {answers[0].hex(' ') if answers else 'none'}", flush=True)
            pump(1.5)
    else:
        def changed(interface, values, _, path=None):
            if interface != "org.bluez.GattCharacteristic1" or "Value" not in values or path not in chars:
                return
            data = bytes(values["Value"])
            if last.get(path) != data:
                last[path] = data
                print(f"{time.time() - start:6.2f} {short(str(chars[path]['UUID']))}: {data.hex(' ')}", flush=True)

        bus.add_signal_receiver(changed, "PropertiesChanged", "org.freedesktop.DBus.Properties", path_keyword="path")
        for c, v in chars.items():
            if {"notify", "indicate"} & set(map(str, v["Flags"])) and (not only or short(str(v["UUID"])) in only):
                try:
                    dbus.Interface(bus.get_object("org.bluez", c), "org.bluez.GattCharacteristic1").StartNotify()
                except dbus.DBusException as e:
                    print("cannot subscribe", short(str(v["UUID"])), e.get_dbus_message())
        if rideon:
            for c, v in chars.items():
                if str(v["UUID"]).startswith("00000003-19ca-4651-86e5"):
                    dbus.Interface(bus.get_object("org.bluez", c), "org.bluez.GattCharacteristic1").WriteValue(dbus.ByteArray(b"RideOn"), {"type": "command" if "write-without-response" in v["Flags"] else "request"})
                    print("Zwift greeting sent", flush=True)
        start = time.time()
        print("LISTENING", flush=True)
        pump(seconds)
finally:
    try:
        device.Disconnect()
    except dbus.DBusException:
        pass
