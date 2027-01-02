"""Loaded first by unittest discovery, including for tests without support."""
import socket
import unittest
import urllib.request

import no_network  # noqa: F401


class OfflineTests(unittest.TestCase):
    def test_network_blocked(self):
        with self.assertRaisesRegex(AssertionError, "Network access forbidden"):
            urllib.request.urlopen("https://example.com")
        with socket.socket() as sock, self.assertRaisesRegex(AssertionError, "Network access forbidden"):
            sock.connect(("example.com", 443))
