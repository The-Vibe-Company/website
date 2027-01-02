"""Install before importing the watch, under unittest discovery and pytest."""
import socket
import urllib.request


def refuse(*args, **kwargs):
    raise AssertionError("Network access forbidden during tests")


socket.socket.connect = refuse
socket.socket.connect_ex = refuse
socket.create_connection = refuse
socket.getaddrinfo = refuse
urllib.request.urlopen = refuse
