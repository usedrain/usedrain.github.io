# Draw an ASCII cat with a speech bubble containing your message.
# Run: python ascii-cat.py
#      python ascii-cat.py "Hello, world!"

import sys
import unicodedata


def display_width(text):
    """Approximate terminal width for Unicode text."""
    return sum(
        0 if unicodedata.combining(char)
        else 2 if unicodedata.east_asian_width(char) in ("W", "F")
        else 1
        for char in text
    )


def main():
    message = " ".join(sys.argv[1:]) or "meow!"
    message = " ".join(message.split())
    message = message or "meow!"
    width = display_width(message) + 2

    print(" " + "_" * width)
    print(f"< {message} >")
    print(" " + "-" * width)
    print("    \\")
    print("     \\ /\\_/\\")
    print(r"      ( o.o )")
    print(r"       > ^ <")


if __name__ == "__main__":
    main()
