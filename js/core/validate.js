"use strict";

/** Input validators. Each returns a cleaned value or throws an Error with a user-facing message. */
const Check = {
  /** Accepts 09171234567, 9171234567 or 639171234567; returns 639171234567. */
  phone(value) {
    let digits = String(value).replace(/\D/g, "");
    if (/^0\d{10}$/.test(digits)) digits = "63" + digits.slice(1);
    else if (/^9\d{9}$/.test(digits)) digits = "63" + digits;
    if (!/^639\d{9}$/.test(digits)) {
      throw Error("Enter a valid Philippine mobile number, e.g. 0917 123 4567.");
    }
    return digits;
  },

  /** Plain decimal text only (no "1e3", no "1,000", at most 2 decimals). Returns a number in pesos. */
  amount(value, max = Config.limits.transaction) {
    const text = String(value ?? "").trim();
    if (!/^\d+(\.\d+)?$/.test(text)) throw Error("Enter a valid amount greater than zero, e.g. 250 or 250.50.");
    if (/\.\d{3,}/.test(text)) throw Error("Use at most 2 decimal places.");
    const n = Number(text);
    if (!(n > 0)) throw Error("Enter an amount greater than zero.");
    if (n > max) throw Error("The limit per transaction is " + Fmt.money(max) + ".");
    return n;
  },

  /** New MPIN: right length, not trivial, and typed twice the same. */
  mpin(pin, confirm) {
    if (!new RegExp(`^\\d{${Config.pin.length}}$`).test(pin)) throw Error(`Your MPIN must be ${Config.pin.length} digits.`);
    if (/^(\d)\1+$/.test(pin) || "0123456789".includes(pin) || "9876543210".includes(pin)) {
      throw Error("Choose an MPIN that isn’t a repeated or sequential number.");
    }
    if (pin !== confirm) throw Error("The MPINs don’t match.");
    return pin;
  },

  email: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value),

  account(value) {
    const acct = String(value).trim();
    if (!/^\d{8,16}$/.test(acct)) throw Error("Enter a valid account number (8 to 16 digits).");
    return acct;
  },

  luhn(number) {
    let sum = 0;
    let double = false;
    for (let i = number.length - 1; i >= 0; i--) {
      let digit = +number[i];
      if (double) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      sum += digit;
      double = !double;
    }
    return sum % 10 === 0;
  },

  /** Profile fields shared by sign-up and My Account. `strict` (sign-up) also needs a first and last name and a birth date. */
  profile(f, strict = false) {
    const name = String(f.name || "").trim().replace(/\s+/g, " ");
    const email = String(f.email || "").trim();
    if (name.length < 2) throw Error("Enter your full name.");
    if (name.length > 60) throw Error("That name is too long.");
    if (name.split(" ").length < 2) throw Error("Enter your first and last name."); // ID checks compare every word of the name
    if (email && !Check.email(email)) throw Error("Enter a valid email address.");
    if (strict && !f.birth) throw Error("Enter your date of birth.");
    if (f.birth && (isNaN(new Date(f.birth)) || new Date(f.birth) > new Date())) throw Error("Date of birth can’t be in the future.");
    if (f.birth && new Date(f.birth).getFullYear() < 1900) throw Error("Enter a valid date of birth.");
    return { name, email, birth: f.birth || "", addr: Check.address(f) };
  },

  /** Validates the shared address form fields. */
  address(f) {
    const city = f.city === Address.OTHER ? (f.cityOther || "").trim() : f.city;
    if (!f.region) throw Error("Select your region.");
    if (!f.province) throw Error("Select your province.");
    if (!city) throw Error("Select your city or municipality, or type it in.");
    const street = (f.street || "").trim();
    if (!street) throw Error("Enter your street, house no. or barangay.");
    if (!/^\d{4}$/.test(f.zip)) throw Error("Enter a valid 4-digit ZIP code.");
    return { region: f.region, province: f.province, city, street, zip: f.zip };
  },
};
