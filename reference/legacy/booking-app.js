(globalThis.TURBOPACK || (globalThis.TURBOPACK = [])).push([
  "object" == typeof document ? document.currentScript : void 0,
  43531,
  (e) => {
    "use strict";
    let t = (0, e.i(75254).default)("Check", [
      ["path", { d: "M20 6 9 17l-5-5", key: "1gmf2c" }],
    ]);
    e.s(["Check", 0, t], 43531);
  },
  29377,
  (e) => {
    "use strict";
    let t = (0, e.i(75254).default)("Loader2", [
      ["path", { d: "M21 12a9 9 0 1 1-6.219-8.56", key: "13zald" }],
    ]);
    e.s(["Loader2", 0, t], 29377);
  },
  70756,
  (e) => {
    "use strict";
    let t = (0, e.i(75254).default)("Lock", [
      [
        "rect",
        {
          width: "18",
          height: "11",
          x: "3",
          y: "11",
          rx: "2",
          ry: "2",
          key: "1w4ew1",
        },
      ],
      ["path", { d: "M7 11V7a5 5 0 0 1 10 0v4", key: "fwvmzm" }],
    ]);
    e.s(["Lock", 0, t], 70756);
  },
  87833,
  (e) => {
    "use strict";
    let t = "/api".replace(/\/$/, "");
    class s extends Error {
      constructor(e, t) {
        (super(t?.error || "Something went wrong. Please try again."),
          (this.status = e),
          (this.data = t || {}));
      }
    }
    async function a(e, { method: i = "GET", body: n, keepalive: l } = {}) {
      let r = await fetch(`${t}/${e}`, {
          method: i,
          keepalive: l,
          headers: n ? { "Content-Type": "application/json" } : void 0,
          body: n ? JSON.stringify(n) : void 0,
        }),
        c = null;
      try {
        c = await r.json();
      } catch {}
      if (!r.ok) throw new s(r.status, c);
      return c;
    }
    let i = (e) =>
      new URLSearchParams(
        Object.entries(e).filter(([, e]) => void 0 !== e && "" !== e),
      ).toString();
    function n() {
      return "u" > typeof crypto && crypto.randomUUID
        ? crypto.randomUUID().replace(/-/g, "")
        : Math.random().toString(36).slice(2) + Date.now().toString(36);
    }
    let l = {
      get(e) {
        try {
          return JSON.parse(window.sessionStorage.getItem(e));
        } catch {
          return null;
        }
      },
      set(e, t) {
        try {
          window.sessionStorage.setItem(e, JSON.stringify(t));
        } catch {}
      },
      remove(e) {
        try {
          window.sessionStorage.removeItem(e);
        } catch {}
      },
    };
    function r(e) {
      let t =
        "u" > typeof document &&
        document.cookie.match(RegExp(`(?:^|; )${e}=([^;]*)`));
      return t ? decodeURIComponent(t[1]) : void 0;
    }
    let c = {
      view: "UpsellView",
      accept: "UpsellAccept",
      decline: "UpsellDecline",
    };
    e.s([
      "ApiError",
      0,
      s,
      "PHONE",
      0,
      { label: "+1 346-200-5012", href: "tel:+13462005012" },
      "addDays",
      0,
      function (e, t) {
        let s = new Date(`${e}T12:00:00Z`);
        return (s.setUTCDate(s.getUTCDate() + t), s.toISOString().slice(0, 10));
      },
      "api",
      0,
      {
        catalog: (e) => a(`catalog.php?${i({ preview: e })}`),
        upsells: (e, t, s = []) =>
          a(
            `upsells.php?${i({ vehicle_size: e, package_id: t, extras: s.join(",") })}`,
          ),
        availability: (e, t, s, n, l = 14) =>
          a(
            `availability.php?${i({ location: e, package_id: t, extras: s.join(","), from: n, days: l })}`,
          ),
        checkout: (e) => a("checkout.php", { method: "POST", body: e }),
        release: (e) => a("release.php", { method: "POST", body: { ref: e } }),
        booking: (e) => a(`booking.php?${i({ ref: e })}`),
        membershipCheckout: (e) =>
          a("membership-checkout.php", { method: "POST", body: e }),
        member: (e) => a(`member.php?${i({ ref: e })}`),
      },
      "depositOf",
      0,
      function (e, t) {
        return Math.round((e * t) / 100);
      },
      "durationLabel",
      0,
      function (e) {
        if (e < 60) return `${e} min`;
        let t = e / 60;
        return `${Number.isInteger(t) ? t : t.toFixed(1)} hr${1 === t ? "" : "s"}`;
      },
      "formatDay",
      0,
      function (e, t = { weekday: "short", month: "short", day: "numeric" }) {
        return new Date(`${e}T12:00:00Z`).toLocaleDateString("en-US", {
          ...t,
          timeZone: "UTC",
        });
      },
      "formatTime",
      0,
      function (e) {
        let [t, s] = e.split(":").map(Number);
        return `${((t + 11) % 12) + 1}:${String(s).padStart(2, "0")} ${t < 12 ? "AM" : "PM"}`;
      },
      "metaCookies",
      0,
      function () {
        return { fbp: r("_fbp"), fbc: r("_fbc") };
      },
      "money",
      0,
      function (e) {
        return `$${(e / 100).toFixed(2)}`;
      },
      "priceOf",
      0,
      function (e, t) {
        return e?.prices?.[t] ?? 0;
      },
      "shopToday",
      0,
      function () {
        return new Intl.DateTimeFormat("en-CA", {
          timeZone: "America/Chicago",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).format(new Date());
      },
      "storage",
      0,
      l,
      "trackUpsell",
      0,
      function (e, t) {
        let s;
        if (!t.length) return;
        let i = t.map((e) => ({ ...e, event_id: n() }));
        (window.fbq &&
          i.forEach((t) =>
            window.fbq(
              "trackCustom",
              c[t.action],
              {
                location: e,
                service: t.trigger_item_id,
                offer: t.offer_item_id,
                screen: t.screen,
              },
              { eventID: t.event_id },
            ),
          ),
          a("track.php", {
            method: "POST",
            keepalive: !0,
            body: {
              location: e,
              visit_id:
                ((s = l.get("pineapple_visit")) ||
                  ((s = n()), l.set("pineapple_visit", s)),
                s),
              source_url: window.location.href,
              events: i,
            },
          }).catch(() => {}));
      },
    ]);
  },
  29805,
  (e) => {
    "use strict";
    e.s(
      ["PrimaryButton", () => H, "Shell", () => O, "default", () => $],
      29805,
    );
    var t = e.i(43476),
      s = e.i(71645),
      a = e.i(74080),
      i = e.i(5125),
      n = e.i(64101),
      l = e.i(43531),
      r = e.i(73375),
      c = e.i(29377),
      o = e.i(46897),
      d = e.i(81418),
      m = e.i(83086),
      x = e.i(15788),
      p = e.i(3116),
      h = e.i(70756),
      u = e.i(87833),
      b = e.i(36672),
      g = e.i(5631);
    let f = [
        {
          id: "tidwell",
          name: "North Houston",
          address: "314 W Tidwell Rd, Houston, TX 77091",
        },
        {
          id: "shepherd",
          name: "Montrose",
          address: "3603 S Shepherd Dr, Houston, TX 77098",
        },
      ],
      j = [
        "Sedans — $69.99/month",
        "Mid-Size SUVs — $79.99/month",
        "Trucks & Large SUVs — $89.99/month",
      ],
      w =
        "w-full bg-[#1A1A1A] border border-white/10 rounded-xl px-4 py-3.5 text-base text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#F4B400] focus:ring-1 focus:ring-[#F4B400]/30 transition-all";
    function y({ locations: e, kind: a = "service", defaultLocation: i = "" }) {
      let n = (0, s.useRef)(null),
        [l, r] = (0, s.useState)("idle"),
        o = e?.length ? e : f,
        d = "membership" === a;
      async function m(e) {
        e.preventDefault();
        let t = new FormData(n.current),
          s = o.find((e) => e.id === t.get("location"));
        r("sending");
        try {
          let e = d ? `Membership: ${t.get("plan")}` : t.get("service"),
            a = d
              ? `MEMBERSHIP REQUEST
Home location: ${s?.name} — ${s?.address}
Plan: ${t.get("plan")}
Vehicle: ${t.get("vehicle") || "not given"}`
              : `BOOKING REQUEST (online booking is off)
Location: ${s?.name} — ${s?.address}
Preferred: ${t.get("date")} ${t.get("time")}
Service: ${e}`;
          (await b.default.send(
            "service_hls4mmn",
            "template_15c9zkj",
            {
              name: t.get("name"),
              title: `${d ? "Membership" : "Booking"} request — ${s?.name}`,
              phone: t.get("phone"),
              service: e,
              reply_to: t.get("email"),
              first_name: String(t.get("name")).split(" ")[0],
              last_name: String(t.get("name")).split(" ").slice(1).join(" "),
              message: `${a}

${t.get("message") || ""}`,
            },
            "y-ZucDnSPLBvbQT0U",
          ),
            r("sent"),
            window.fbq && window.fbq("track", "Lead"),
            window.gtag &&
              window.gtag("event", "conversion", {
                send_to: "AW-18069217579/1aM8CIvMyqEcEKvCiahD",
              }));
        } catch {
          r("error");
        }
      }
      return "sent" === l
        ? (0, t.jsxs)("div", {
            className: "text-center py-16",
            children: [
              (0, t.jsx)(g.CheckCircle, {
                className: "w-12 h-12 text-[#F4B400] mx-auto mb-4",
                strokeWidth: 1.5,
              }),
              (0, t.jsx)("h1", {
                className: "text-2xl font-extrabold text-white mb-2",
                children: "Request received",
              }),
              (0, t.jsx)("p", {
                className: "text-zinc-400 font-light",
                children: d
                  ? "We’ll call or text you shortly to get your membership set up."
                  : "We’ll call or text you shortly to confirm your appointment.",
              }),
            ],
          })
        : (0, t.jsxs)("form", {
            ref: n,
            onSubmit: m,
            children: [
              (0, t.jsxs)("div", {
                className: "flex items-center gap-3 mb-3",
                children: [
                  (0, t.jsx)("span", { className: "w-6 h-px bg-[#F4B400]" }),
                  (0, t.jsx)("span", {
                    className:
                      "text-[#F4B400] text-xs font-bold tracking-[0.3em] uppercase",
                    children: d ? "Membership" : "Book a service",
                  }),
                ],
              }),
              (0, t.jsx)("h1", {
                className:
                  "text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-2",
                children: d ? "Join a membership" : "Request an appointment",
              }),
              (0, t.jsxs)("p", {
                className: "text-sm text-zinc-400 font-light mb-8",
                children: [
                  d
                    ? "Pick your plan and we’ll contact you to finish signing up. Month-to-month, valid at both locations."
                    : "Tell us when you’d like to come in and we’ll confirm by phone.",
                  " ",
                  "Prefer to talk? Call ",
                  (0, t.jsx)("a", {
                    href: u.PHONE.href,
                    className: "text-[#F4B400]",
                    children: u.PHONE.label,
                  }),
                  ".",
                ],
              }),
              (0, t.jsxs)("div", {
                className: "space-y-4",
                children: [
                  (0, t.jsxs)("select", {
                    name: "location",
                    required: !0,
                    className: w,
                    defaultValue: o.some((e) => e.id === i) ? i : "",
                    children: [
                      (0, t.jsx)("option", {
                        value: "",
                        disabled: !0,
                        children: d ? "Home location" : "Location",
                      }),
                      o.map((e) =>
                        (0, t.jsxs)(
                          "option",
                          { value: e.id, children: [e.name, " — ", e.address] },
                          e.id,
                        ),
                      ),
                    ],
                  }),
                  d
                    ? (0, t.jsxs)(t.Fragment, {
                        children: [
                          (0, t.jsxs)("select", {
                            name: "plan",
                            required: !0,
                            className: w,
                            defaultValue: "",
                            children: [
                              (0, t.jsx)("option", {
                                value: "",
                                disabled: !0,
                                children: "Plan",
                              }),
                              j.map((e) =>
                                (0, t.jsx)("option", { children: e }, e),
                              ),
                            ],
                          }),
                          (0, t.jsx)("input", {
                            name: "vehicle",
                            placeholder: "Vehicle (make, model, color)",
                            className: w,
                          }),
                        ],
                      })
                    : (0, t.jsxs)(t.Fragment, {
                        children: [
                          (0, t.jsx)("input", {
                            name: "service",
                            required: !0,
                            placeholder: "Service (e.g. Executive detail)",
                            className: w,
                          }),
                          (0, t.jsxs)("div", {
                            className: "grid grid-cols-2 gap-3",
                            children: [
                              (0, t.jsx)("input", {
                                name: "date",
                                type: "date",
                                required: !0,
                                className: w,
                              }),
                              (0, t.jsx)("input", {
                                name: "time",
                                type: "time",
                                required: !0,
                                className: w,
                              }),
                            ],
                          }),
                        ],
                      }),
                  (0, t.jsx)("input", {
                    name: "name",
                    required: !0,
                    autoComplete: "name",
                    placeholder: "Full name",
                    className: w,
                  }),
                  (0, t.jsx)("input", {
                    name: "phone",
                    type: "tel",
                    required: !0,
                    autoComplete: "tel",
                    placeholder: "Mobile phone",
                    className: w,
                  }),
                  (0, t.jsx)("input", {
                    name: "email",
                    type: "email",
                    required: !0,
                    autoComplete: "email",
                    placeholder: "Email",
                    className: w,
                  }),
                  (0, t.jsx)("textarea", {
                    name: "message",
                    rows: 3,
                    placeholder: "Anything we should know? (optional)",
                    className: w,
                  }),
                ],
              }),
              "error" === l &&
                (0, t.jsxs)("p", {
                  className: "text-sm text-red-400 mt-4",
                  children: [
                    "Couldn’t send — please call us at ",
                    u.PHONE.label,
                    ".",
                  ],
                }),
              (0, t.jsxs)("button", {
                disabled: "sending" === l,
                className:
                  "mt-6 w-full flex items-center justify-center gap-2 rounded-xl bg-[#F4B400] py-4 text-sm font-semibold text-black hover:bg-white transition-all disabled:opacity-50",
                children: [
                  "sending" === l &&
                    (0, t.jsx)(c.Loader2, {
                      className: "w-4 h-4 animate-spin",
                    }),
                  " Send request",
                ],
              }),
            ],
          });
    }
    let N =
        "w-full bg-[#1A1A1A] border border-white/10 rounded-xl px-4 py-3.5 text-base text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#F4B400] focus:ring-1 focus:ring-[#F4B400]/30 transition-all",
      v = [
        "Unlimited Starter washes",
        "30% off every upgrade",
        "Free Deluxe wash the day you join",
        "Valid at both locations",
        "Month to month — no contract",
      ];
    function k({ catalog: e, defaultLocation: a = "" }) {
      let i = e.memberships.plans,
        [n, r] = (0, s.useState)(i.find((e) => "suv" === e.id)?.id || i[0]?.id),
        [m, x] = (0, s.useState)(e.locations.some((e) => e.id === a) ? a : ""),
        [p, b] = (0, s.useState)({
          name: "",
          phone: "",
          email: "",
          plate: "",
          vehicle: "",
        }),
        [g, f] = (0, s.useState)({}),
        [j, w] = (0, s.useState)(""),
        [y, F] = (0, s.useState)(!1),
        C = i.find((e) => e.id === n),
        S = new URLSearchParams(window.location.search).get("cancelled"),
        B = (e) => (t) => b((s) => ({ ...s, [e]: t.target.value }));
      async function A(e) {
        if ((e.preventDefault(), !m)) return w("Choose your home location.");
        (F(!0), w(""), f({}));
        try {
          let t = await u.api.membershipCheckout({
            location: m,
            plan_id: n,
            plate: p.plate,
            vehicle_info: p.vehicle,
            customer: { name: p.name, phone: p.phone, email: p.email },
            website: e.target.website.value,
            preview: u.storage.get("pineapple_preview") || void 0,
            source_url: window.location.href,
            ...(0, u.metaCookies)(),
          });
          (window.fbq &&
            window.fbq("track", "InitiateCheckout", {
              value: C.price_cents / 100,
              currency: "USD",
              content_ids: [`membership_${n}`],
            }),
            (window.location.href = t.checkout_url));
        } catch (e) {
          if ((F(!1), e instanceof u.ApiError && e.data.fallback))
            return window.location.reload();
          (f(e.data?.fields || {}), w(e.message));
        }
      }
      return (0, t.jsxs)("form", {
        onSubmit: A,
        noValidate: !0,
        children: [
          (0, t.jsxs)("div", {
            className: "flex items-center gap-3 mb-3",
            children: [
              (0, t.jsx)("span", { className: "w-6 h-px bg-[#F4B400]" }),
              (0, t.jsx)("span", {
                className:
                  "text-[#F4B400] text-xs font-bold tracking-[0.3em] uppercase",
                children: "Membership",
              }),
            ],
          }),
          (0, t.jsx)("h1", {
            className:
              "text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-2",
            children: "Join Pineapple Autospa",
          }),
          (0, t.jsx)("ul", {
            className:
              "flex flex-wrap gap-x-4 gap-y-1 text-sm text-zinc-400 mb-8",
            children: v.map((e) =>
              (0, t.jsxs)(
                "li",
                {
                  className: "flex items-center gap-1.5",
                  children: [
                    (0, t.jsx)(l.Check, {
                      className: "w-3.5 h-3.5 text-[#F4B400]",
                    }),
                    e,
                  ],
                },
                e,
              ),
            ),
          }),
          S &&
            (0, t.jsx)("p", {
              className:
                "mb-6 rounded-xl border border-[#F4B400]/30 bg-[#F4B400]/10 px-4 py-3 text-sm text-[#F4B400]",
              children:
                "Payment was cancelled — nothing was charged. You can try again below.",
            }),
          (0, t.jsx)("p", {
            className:
              "text-xs font-medium text-zinc-500 tracking-widest uppercase mb-3",
            children: "Your vehicle",
          }),
          (0, t.jsx)("div", {
            className: "space-y-3 mb-8",
            children: i.map((e) =>
              (0, t.jsxs)(
                "button",
                {
                  type: "button",
                  onClick: () => r(e.id),
                  className: `w-full text-left rounded-2xl border p-4 sm:p-5 flex items-center gap-4 transition-all ${n === e.id ? "border-[#F4B400] bg-[#F4B400]/5" : "border-white/10 bg-[#1A1A1A] hover:border-[#F4B400]/50"}`,
                  children: [
                    (0, t.jsx)("span", {
                      className: `w-5 h-5 rounded-full border-2 shrink-0 ${n === e.id ? "border-[#F4B400] bg-[#F4B400]" : "border-white/30"}`,
                    }),
                    (0, t.jsxs)("span", {
                      className: "flex-1",
                      children: [
                        (0, t.jsx)("span", {
                          className: "block text-white font-semibold",
                          children: e.name,
                        }),
                        e.note &&
                          (0, t.jsx)("span", {
                            className: "block text-zinc-500 text-xs mt-0.5",
                            children: e.note,
                          }),
                      ],
                    }),
                    (0, t.jsxs)("span", {
                      className: "text-right",
                      children: [
                        (0, t.jsx)("span", {
                          className: "text-[#F4B400] font-bold",
                          children: (0, u.money)(e.price_cents),
                        }),
                        (0, t.jsx)("span", {
                          className: "block text-zinc-500 text-xs",
                          children: "/month",
                        }),
                      ],
                    }),
                  ],
                },
                e.id,
              ),
            ),
          }),
          (0, t.jsx)("p", {
            className:
              "text-xs font-medium text-zinc-500 tracking-widest uppercase mb-1",
            children: "Home location",
          }),
          (0, t.jsx)("p", {
            className: "text-xs text-zinc-500 mb-3",
            children: "Where you’ll go most. Your membership works at both.",
          }),
          (0, t.jsx)("div", {
            className: "grid sm:grid-cols-2 gap-3 mb-8",
            children: e.locations.map((e) =>
              (0, t.jsxs)(
                "button",
                {
                  type: "button",
                  onClick: () => x(e.id),
                  className: `relative rounded-2xl border p-4 text-left transition-all ${m === e.id ? "border-[#F4B400] bg-[#F4B400]/5" : "border-white/10 bg-[#1A1A1A] hover:border-[#F4B400]/50"}`,
                  children: [
                    m === e.id &&
                      (0, t.jsx)(l.Check, {
                        className:
                          "absolute top-3 right-3 w-4 h-4 text-[#F4B400]",
                      }),
                    (0, t.jsx)(o.MapPin, {
                      className: "w-4 h-4 text-[#F4B400] mb-2",
                      strokeWidth: 1.5,
                    }),
                    (0, t.jsx)("p", {
                      className: "text-white font-semibold text-sm",
                      children: e.name,
                    }),
                    (0, t.jsx)("p", {
                      className: "text-zinc-500 text-xs mt-0.5",
                      children: e.address,
                    }),
                  ],
                },
                e.id,
              ),
            ),
          }),
          (0, t.jsx)("p", {
            className:
              "text-xs font-medium text-zinc-500 tracking-widest uppercase mb-3",
            children: "Your details",
          }),
          (0, t.jsxs)("div", {
            className: "space-y-4 mb-8",
            children: [
              (0, t.jsx)(_, {
                error: g.name,
                children: (0, t.jsx)("input", {
                  required: !0,
                  autoComplete: "name",
                  placeholder: "Full name",
                  value: p.name,
                  onChange: B("name"),
                  className: N,
                }),
              }),
              (0, t.jsx)(_, {
                error: g.phone,
                children: (0, t.jsx)("input", {
                  required: !0,
                  type: "tel",
                  inputMode: "tel",
                  autoComplete: "tel",
                  placeholder: "Mobile phone",
                  value: p.phone,
                  onChange: B("phone"),
                  className: N,
                }),
              }),
              (0, t.jsx)(_, {
                error: g.email,
                children: (0, t.jsx)("input", {
                  required: !0,
                  type: "email",
                  inputMode: "email",
                  autoComplete: "email",
                  placeholder: "Email",
                  value: p.email,
                  onChange: B("email"),
                  className: N,
                }),
              }),
              (0, t.jsx)(_, {
                error: g.plate,
                children: (0, t.jsx)("input", {
                  required: !0,
                  autoCapitalize: "characters",
                  placeholder: "License plate",
                  value: p.plate,
                  onChange: B("plate"),
                  className: `${N} uppercase`,
                }),
              }),
              (0, t.jsx)("input", {
                placeholder: "Vehicle (optional — make, model, color)",
                value: p.vehicle,
                onChange: B("vehicle"),
                className: N,
              }),
              (0, t.jsx)("input", {
                name: "website",
                tabIndex: -1,
                autoComplete: "off",
                className: "hidden",
                "aria-hidden": !0,
              }),
            ],
          }),
          C &&
            (0, t.jsxs)("div", {
              className:
                "rounded-2xl border border-white/10 bg-[#1A1A1A] p-5 mb-6 text-sm",
              children: [
                (0, t.jsxs)("div", {
                  className: "flex justify-between text-white font-semibold",
                  children: [
                    (0, t.jsxs)("span", { children: [C.name, " membership"] }),
                    (0, t.jsxs)("span", {
                      children: [(0, u.money)(C.price_cents), "/month"],
                    }),
                  ],
                }),
                (0, t.jsxs)("p", {
                  className: "text-zinc-500 text-xs mt-2",
                  children: [
                    "You’re charged ",
                    (0, u.money)(C.price_cents),
                    " today, then every month on the same date. To cancel, just call or email us — no fees.",
                  ],
                }),
              ],
            }),
          j &&
            (0, t.jsx)("p", {
              className: "text-sm text-red-400 mb-4",
              children: j,
            }),
          (0, t.jsxs)(H, {
            type: "submit",
            disabled: y || !C,
            children: [
              y
                ? (0, t.jsx)(c.Loader2, { className: "w-4 h-4 animate-spin" })
                : (0, t.jsx)(h.Lock, { className: "w-4 h-4" }),
              "Join for ",
              C ? (0, u.money)(C.price_cents) : "",
              "/month",
            ],
          }),
          (0, t.jsxs)("p", {
            className:
              "flex items-center justify-center gap-1.5 text-xs text-zinc-500 mt-3",
            children: [
              (0, t.jsx)(d.ShieldCheck, { className: "w-3.5 h-3.5" }),
              " Secure payment by Stripe · Questions? ",
              (0, t.jsx)("a", {
                className: "text-[#F4B400]",
                href: u.PHONE.href,
                children: u.PHONE.label,
              }),
            ],
          }),
        ],
      });
    }
    function _({ error: e, children: s }) {
      return (0, t.jsxs)("div", {
        children: [
          s,
          e &&
            (0, t.jsx)("p", {
              className: "text-xs text-red-400 mt-1.5",
              children: e,
            }),
        ],
      });
    }
    let F = "pineapple_booking_draft",
      C = ["setup", "service", "upgrade", "addons", "time", "details"],
      S = [
        { id: "sedan", label: "Sedan / Compact", Icon: i.Car },
        { id: "suv", label: "Mid-size SUV", Icon: n.CarFront },
        { id: "truck", label: "Truck / Large SUV", Icon: x.Truck },
      ],
      B = [
        { title: "Hand Wash & Detail", categories: ["wash"] },
        { title: "Protection & Tint", categories: ["ceramic", "tint"] },
      ],
      A = {
        step: "setup",
        location: "",
        vehicle: "",
        packageId: "",
        upgradedFrom: null,
        extras: [],
        date: "",
        time: "",
        customer: { name: "", email: "", phone: "" },
        vehicleInfo: "",
        notes: "",
      };
    function $() {
      let [e, a] = (0, s.useState)(null),
        [i, n] = (0, s.useState)("loading"),
        [l, o] = (0, s.useState)(""),
        [d, m] = (0, s.useState)(A),
        [x, p] = (0, s.useState)(null),
        [h, b] = (0, s.useState)(""),
        g = (0, s.useRef)(null);
      ((0, s.useEffect)(() => {
        let e = new URLSearchParams(window.location.search);
        o(e.get("location") || "");
        let t = "membership" === e.get("type");
        (e.get("preview") &&
          u.storage.set("pineapple_preview", e.get("preview")),
          u.api
            .catalog(u.storage.get("pineapple_preview") || void 0)
            .then((s) => {
              if ((a(s), t))
                return n(
                  s.enabled && s.memberships?.ready ? "join" : "membership",
                );
              if (!s.enabled) return n("fallback");
              let i = u.storage.get(F),
                l = e.get("cancelled"),
                r = { ...A };
              if (i && l)
                ((r = { ...A, ...i, step: "details" }),
                  u.api.release(l).catch(() => {}),
                  b(
                    "Payment was cancelled. Your details are saved — pay the deposit when you’re ready to lock in your slot.",
                  ));
              else {
                let t = e.get("location");
                s.locations.some((e) => e.id === t) && (r.location = t);
                let a = e.get("service");
                s.items.some((e) => e.id === a && "package" === e.kind) &&
                  (r.packageId = a);
              }
              (m(r), n("ready"));
            })
            .catch(() => n(t ? "membership" : "fallback")));
      }, []),
        (0, s.useEffect)(() => {
          "ready" === i && u.storage.set(F, d);
        }, [d, i]));
      let f = (0, s.useMemo)(
          () => Object.fromEntries((e?.items || []).map((e) => [e.id, e])),
          [e],
        ),
        j = (e) => m((t) => ({ ...t, ...e })),
        w = (e) => {
          (b(""),
            j({ step: e }),
            g.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
        },
        N = (0, s.useMemo)(() => {
          if (!d.packageId || !d.vehicle || !f[d.packageId]) return null;
          let t = [d.packageId, ...d.extras]
              .filter((e) => f[e])
              .map((e) => ({
                id: e,
                name: f[e].name,
                price: (0, u.priceOf)(f[e], d.vehicle),
              })),
            s = t.reduce((e, t) => e + t.price, 0),
            a = (0, u.depositOf)(s, e.deposit_percent);
          return { lines: t, subtotal: s, deposit: a, balance: s - a };
        }, [d.packageId, d.extras, d.vehicle, f, e]),
        v = (0, s.useCallback)(
          async (e, t = []) => {
            p(null);
            let s = await u.api.upsells(d.vehicle, e, t);
            return (p(s), s);
          },
          [d.vehicle],
        );
      async function _(e) {
        j({ packageId: e, upgradedFrom: null, extras: [], time: "" });
        try {
          let t = await v(e, []);
          w(t.upgrade ? "upgrade" : "addons");
        } catch {
          b("Could not load options. Please try again.");
        }
      }
      async function S(e) {
        let t = x.upgrade;
        ((0, u.trackUpsell)(d.location, [
          {
            trigger_item_id: d.packageId,
            offer_item_id: t.item_id,
            screen: "upgrade",
            action: e ? "accept" : "decline",
          },
        ]),
          e &&
            (j({ packageId: t.item_id, upgradedFrom: d.packageId, extras: [] }),
            await v(t.item_id, []).catch(() => {})),
          w("addons"));
      }
      if (
        ((0, s.useEffect)(() => {
          "ready" === i &&
            ["upgrade", "addons"].includes(d.step) &&
            d.packageId &&
            !x &&
            v(d.packageId, []).catch(() => w("service"));
        }, [i, d.step]),
        "loading" === i)
      )
        return (0, t.jsx)(O, {
          children: (0, t.jsx)("div", {
            className: "flex justify-center py-24",
            children: (0, t.jsx)(c.Loader2, {
              className: "w-6 h-6 text-[#F4B400] animate-spin",
            }),
          }),
        });
      if ("join" === i)
        return (0, t.jsx)(O, {
          children: (0, t.jsx)(k, { catalog: e, defaultLocation: l }),
        });
      if ("fallback" === i || "membership" === i)
        return (0, t.jsx)(O, {
          children: (0, t.jsx)(y, {
            locations: e?.locations,
            kind: "membership" === i ? "membership" : "service",
            defaultLocation: l,
          }),
        });
      let B = e.locations.find((e) => e.id === d.location),
        $ = C.filter((e) => "upgrade" !== e),
        P = Math.max(0, $.indexOf("upgrade" === d.step ? "addons" : d.step)),
        D = {
          service: "setup",
          upgrade: "service",
          addons: "service",
          time: "addons",
          details: "time",
        }[d.step];
      return (0, t.jsxs)(O, {
        children: [
          (0, t.jsx)("div", { ref: g, className: "scroll-mt-28" }),
          (0, t.jsxs)("div", {
            className: "flex items-center justify-between mb-6",
            children: [
              D
                ? (0, t.jsxs)("button", {
                    onClick: () => w(D),
                    className:
                      "flex items-center gap-1 text-sm text-zinc-400 hover:text-white -ml-1 py-2 pr-3",
                    children: [
                      (0, t.jsx)(r.ChevronLeft, { className: "w-4 h-4" }),
                      " Back",
                    ],
                  })
                : (0, t.jsx)("span", {}),
              (0, t.jsxs)("span", {
                className: "text-xs text-zinc-500 tracking-widest uppercase",
                children: ["Step ", P + 1, " of ", $.length],
              }),
            ],
          }),
          (0, t.jsx)("div", {
            className: "flex gap-1.5 mb-8",
            "aria-hidden": !0,
            children: $.map((e, s) =>
              (0, t.jsx)(
                "span",
                {
                  className: `h-1 flex-1 rounded-full ${s <= P ? "bg-[#F4B400]" : "bg-white/10"}`,
                },
                e,
              ),
            ),
          }),
          h &&
            (0, t.jsx)("p", {
              className:
                "mb-6 rounded-xl border border-[#F4B400]/30 bg-[#F4B400]/10 px-4 py-3 text-sm text-[#F4B400]",
              children: h,
            }),
          "setup" === d.step &&
            (0, t.jsx)(I, {
              catalog: e,
              draft: d,
              update: j,
              onNext: () => (d.packageId ? _(d.packageId) : w("service")),
            }),
          "service" === d.step &&
            (0, t.jsx)(z, {
              items: e.items,
              vehicle: d.vehicle,
              selected: d.packageId,
              onChoose: _,
            }),
          "upgrade" === d.step &&
            (x?.upgrade
              ? (0, t.jsx)(E, {
                  current: f[d.packageId],
                  offer: x.upgrade,
                  location: d.location,
                  packageId: d.packageId,
                  onAnswer: S,
                })
              : (0, t.jsx)(Y, {})),
          "addons" === d.step &&
            (x
              ? (0, t.jsx)(T, {
                  pkg: f[d.packageId],
                  upgradedFrom: d.upgradedFrom && f[d.upgradedFrom],
                  addons: x.addons,
                  extras: d.extras,
                  location: d.location,
                  onToggle: (e) =>
                    j({
                      extras: d.extras.includes(e)
                        ? d.extras.filter((t) => t !== e)
                        : [...d.extras, e],
                    }),
                })
              : (0, t.jsx)(Y, {})),
          "time" === d.step && (0, t.jsx)(M, { draft: d, update: j }),
          "details" === d.step &&
            (0, t.jsx)(U, {
              draft: d,
              update: j,
              cart: N,
              catalog: e,
              location: B,
              items: f,
              goTo: w,
            }),
          N &&
            ["addons", "time"].includes(d.step) &&
            (0, t.jsxs)(W, {
              cart: N,
              percent: e.deposit_percent,
              children: [
                "addons" === d.step &&
                  (0, t.jsx)(H, {
                    onClick: function () {
                      let e = (x?.addons || []).filter((e) => e.featured),
                        t = e.map((e) => ({
                          trigger_item_id: d.packageId,
                          offer_item_id: e.item_id,
                          screen: "addons",
                          action: d.extras.includes(e.item_id)
                            ? "accept"
                            : "decline",
                        }));
                      (d.extras
                        .filter((t) => !e.some((e) => e.item_id === t))
                        .forEach((e) =>
                          t.push({
                            trigger_item_id: d.packageId,
                            offer_item_id: e,
                            screen: "addons",
                            action: "accept",
                          }),
                        ),
                        (0, u.trackUpsell)(d.location, t),
                        j({ time: "" }),
                        w("time"));
                    },
                    children: "Continue",
                  }),
                "time" === d.step &&
                  (0, t.jsx)(H, {
                    disabled: !d.date || !d.time,
                    onClick: () => w("details"),
                    children: "Continue",
                  }),
              ],
            }),
        ],
      });
    }
    function I({ catalog: e, draft: s, update: a, onNext: i }) {
      return (0, t.jsxs)("div", {
        children: [
          (0, t.jsx)(L, {
            eyebrow: "Book online",
            title: "Where and what are we washing?",
          }),
          (0, t.jsx)(q, { children: "Location" }),
          (0, t.jsx)("div", {
            className: "grid sm:grid-cols-2 gap-3 mb-8",
            children: e.locations.map((e) =>
              (0, t.jsxs)(
                V,
                {
                  selected: s.location === e.id,
                  onClick: () => a({ location: e.id, time: "" }),
                  children: [
                    (0, t.jsx)(o.MapPin, {
                      className: "w-4 h-4 text-[#F4B400] mb-3",
                      strokeWidth: 1.5,
                    }),
                    (0, t.jsx)("p", {
                      className: "text-white font-semibold text-sm",
                      children: e.name,
                    }),
                    (0, t.jsx)("p", {
                      className: "text-zinc-500 text-xs mt-0.5",
                      children: e.address,
                    }),
                  ],
                },
                e.id,
              ),
            ),
          }),
          (0, t.jsx)(q, { children: "Vehicle size" }),
          (0, t.jsx)("div", {
            className: "grid grid-cols-3 gap-3 mb-10",
            children: S.map(({ id: e, label: i, Icon: n }) =>
              (0, t.jsxs)(
                V,
                {
                  selected: s.vehicle === e,
                  onClick: () => a({ vehicle: e }),
                  className: "text-center",
                  children: [
                    (0, t.jsx)(n, {
                      className: "w-6 h-6 mx-auto mb-2 text-[#F4B400]",
                      strokeWidth: 1.5,
                    }),
                    (0, t.jsx)("p", {
                      className:
                        "text-white text-xs sm:text-sm font-medium leading-tight",
                      children: i,
                    }),
                  ],
                },
                e,
              ),
            ),
          }),
          (0, t.jsx)(H, {
            disabled: !s.location || !s.vehicle,
            onClick: i,
            children: "Continue",
          }),
        ],
      });
    }
    function z({ items: e, vehicle: a, selected: i, onChoose: n }) {
      let [l, r] = (0, s.useState)("");
      return (0, t.jsxs)("div", {
        children: [
          (0, t.jsx)(L, { eyebrow: "Services", title: "Choose your service" }),
          B.map((s) =>
            (0, t.jsxs)(
              "div",
              {
                className: "mb-8",
                children: [
                  (0, t.jsx)(q, { children: s.title }),
                  (0, t.jsx)("div", {
                    className: "space-y-3",
                    children: e
                      .filter(
                        (e) =>
                          "package" === e.kind &&
                          s.categories.includes(e.category),
                      )
                      .map((e) =>
                        (0, t.jsxs)(
                          "button",
                          {
                            disabled: !!l,
                            onClick: async () => {
                              (r(e.id), await n(e.id), r(""));
                            },
                            className: `w-full text-left rounded-2xl border p-4 sm:p-5 transition-all flex items-start gap-4 ${i === e.id ? "border-[#F4B400] bg-[#F4B400]/5" : "border-white/10 bg-[#1A1A1A] hover:border-[#F4B400]/50"}`,
                            children: [
                              (0, t.jsxs)("div", {
                                className: "flex-1 min-w-0",
                                children: [
                                  (0, t.jsx)("p", {
                                    className: "text-white font-semibold",
                                    children: e.name,
                                  }),
                                  e.description &&
                                    (0, t.jsx)("p", {
                                      className:
                                        "text-zinc-400 text-sm font-light mt-1 leading-relaxed",
                                      children: e.description,
                                    }),
                                  (0, t.jsxs)("p", {
                                    className:
                                      "text-zinc-500 text-xs mt-2 flex items-center gap-1",
                                    children: [
                                      (0, t.jsx)(p.Clock, {
                                        className: "w-3 h-3",
                                      }),
                                      " about ",
                                      (0, u.durationLabel)(e.duration_min),
                                    ],
                                  }),
                                ],
                              }),
                              (0, t.jsx)("div", {
                                className: "text-right shrink-0",
                                children:
                                  l === e.id
                                    ? (0, t.jsx)(c.Loader2, {
                                        className:
                                          "w-5 h-5 text-[#F4B400] animate-spin",
                                      })
                                    : (0, t.jsx)("p", {
                                        className: "text-[#F4B400] font-bold",
                                        children: (0, u.money)(
                                          (0, u.priceOf)(e, a),
                                        ),
                                      }),
                              }),
                            ],
                          },
                          e.id,
                        ),
                      ),
                  }),
                ],
              },
              s.title,
            ),
          ),
        ],
      });
    }
    function E({
      current: e,
      offer: a,
      location: i,
      packageId: n,
      onAnswer: l,
    }) {
      let [r, c] = (0, s.useState)(!1),
        o = (0, s.useRef)("");
      (0, s.useEffect)(() => {
        let e = `${n}>${a.item_id}`;
        o.current !== e &&
          ((o.current = e),
          (0, u.trackUpsell)(i, [
            {
              trigger_item_id: n,
              offer_item_id: a.item_id,
              screen: "upgrade",
              action: "view",
            },
          ]));
      }, [i, n, a.item_id]);
      let d = async (e) => {
        (c(!0), await l(e), c(!1));
      };
      return (0, t.jsxs)("div", {
        children: [
          (0, t.jsx)(L, {
            eyebrow: "Recommended upgrade",
            title: `Upgrade to ${a.name}?`,
          }),
          (0, t.jsxs)("div", {
            className:
              "rounded-3xl border border-[#F4B400]/40 bg-gradient-to-b from-[#F4B400]/10 to-[#1A1A1A] p-6 sm:p-8 mb-6",
            children: [
              (0, t.jsx)(m.Sparkles, {
                className: "w-6 h-6 text-[#F4B400] mb-4",
                strokeWidth: 1.5,
              }),
              (0, t.jsx)("p", {
                className: "text-white text-lg font-semibold",
                children: a.name,
              }),
              a.description &&
                (0, t.jsx)("p", {
                  className:
                    "text-zinc-300 text-sm font-light mt-2 leading-relaxed",
                  children: a.description,
                }),
              (0, t.jsxs)("dl", {
                className: "mt-6 space-y-2 text-sm",
                children: [
                  (0, t.jsxs)("div", {
                    className: "flex justify-between text-zinc-400",
                    children: [
                      (0, t.jsx)("dt", { children: e?.name }),
                      (0, t.jsx)("dd", {
                        children: (0, u.money)(a.base_price_cents),
                      }),
                    ],
                  }),
                  (0, t.jsxs)("div", {
                    className: "flex justify-between text-white",
                    children: [
                      (0, t.jsx)("dt", { children: a.name }),
                      (0, t.jsx)("dd", {
                        children: (0, u.money)(a.price_cents),
                      }),
                    ],
                  }),
                  (0, t.jsxs)("div", {
                    className:
                      "flex justify-between pt-3 border-t border-white/10 text-[#F4B400] font-bold text-base",
                    children: [
                      (0, t.jsx)("dt", { children: "Difference" }),
                      (0, t.jsxs)("dd", {
                        children: ["+", (0, u.money)(a.difference_cents)],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
          (0, t.jsxs)("div", {
            className: "grid sm:grid-cols-2 gap-3",
            children: [
              (0, t.jsxs)(H, {
                disabled: r,
                onClick: () => d(!0),
                children: ["Upgrade for +", (0, u.money)(a.difference_cents)],
              }),
              (0, t.jsxs)("button", {
                disabled: r,
                onClick: () => d(!1),
                className:
                  "w-full rounded-xl border border-white/15 py-4 text-sm font-medium text-white hover:bg-white/5 transition-colors",
                children: ["No thanks, keep ", e?.name],
              }),
            ],
          }),
        ],
      });
    }
    function T({
      pkg: e,
      upgradedFrom: a,
      addons: i,
      extras: n,
      location: l,
      onToggle: r,
    }) {
      let c = (0, s.useRef)(""),
        o = i.filter((e) => e.featured),
        d = i.filter((e) => !e.featured);
      return (
        (0, s.useEffect)(() => {
          o.length &&
            c.current !== e.id &&
            ((c.current = e.id),
            (0, u.trackUpsell)(
              l,
              o.map((t) => ({
                trigger_item_id: e.id,
                offer_item_id: t.item_id,
                screen: "addons",
                action: "view",
              })),
            ));
        }, [e.id]),
        (0, t.jsxs)("div", {
          children: [
            (0, t.jsx)(L, {
              eyebrow: "Extras",
              title: "Add anything else?",
              sub: `${e.name}${a ? " — upgraded" : ""}. Extras are optional.`,
            }),
            o.length > 0 &&
              (0, t.jsxs)(t.Fragment, {
                children: [
                  (0, t.jsxs)(q, { children: ["Recommended with ", e.name] }),
                  (0, t.jsx)("div", {
                    className: "space-y-3 mb-8",
                    children: o.map((e) =>
                      (0, t.jsx)(
                        P,
                        {
                          addon: e,
                          on: n.includes(e.item_id),
                          onToggle: r,
                          highlight: !0,
                        },
                        e.item_id,
                      ),
                    ),
                  }),
                ],
              }),
            d.length > 0 &&
              (0, t.jsxs)(t.Fragment, {
                children: [
                  (0, t.jsx)(q, { children: "More extras" }),
                  (0, t.jsx)("div", {
                    className: "space-y-3",
                    children: d.map((e) =>
                      (0, t.jsx)(
                        P,
                        { addon: e, on: n.includes(e.item_id), onToggle: r },
                        e.item_id,
                      ),
                    ),
                  }),
                ],
              }),
          ],
        })
      );
    }
    function P({ addon: e, on: s, onToggle: a, highlight: i }) {
      return (0, t.jsxs)("button", {
        role: "switch",
        "aria-checked": s,
        onClick: () => a(e.item_id),
        className: `w-full text-left rounded-2xl border p-4 flex items-center gap-4 transition-all ${s ? "border-[#F4B400] bg-[#F4B400]/5" : i ? "border-[#F4B400]/30 bg-[#1A1A1A]" : "border-white/10 bg-[#1A1A1A]"}`,
        children: [
          (0, t.jsx)("span", {
            className: `w-11 h-6 rounded-full shrink-0 relative transition-colors ${s ? "bg-[#F4B400]" : "bg-white/15"}`,
            children: (0, t.jsx)("span", {
              className: `absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${s ? "left-[22px]" : "left-0.5"}`,
            }),
          }),
          (0, t.jsxs)("span", {
            className: "flex-1 min-w-0",
            children: [
              (0, t.jsx)("span", {
                className: "block text-white text-sm font-medium",
                children: e.name,
              }),
              e.description &&
                (0, t.jsx)("span", {
                  className:
                    "block text-zinc-500 text-xs mt-0.5 leading-relaxed",
                  children: e.description,
                }),
            ],
          }),
          (0, t.jsxs)("span", {
            className: "text-[#F4B400] text-sm font-semibold shrink-0",
            children: ["+", (0, u.money)(e.price_cents)],
          }),
        ],
      });
    }
    function M({ draft: e, update: a }) {
      let [i, n] = (0, s.useState)((0, u.shopToday)()),
        [l, r] = (0, s.useState)(null),
        [c, o] = (0, s.useState)("");
      (0, s.useEffect)(() => {
        let t = !0;
        return (
          r(null),
          o(""),
          u.api
            .availability(e.location, e.packageId, e.extras, i, 14)
            .then((s) => {
              if (!t) return;
              r(s.days);
              let i = Object.keys(s.days).find((e) => s.days[e].length);
              (e.date && s.days[e.date]?.length) ||
                a({ date: i || "", time: "" });
            })
            .catch(() => t && o("Could not load times. Please try again.")),
          () => {
            t = !1;
          }
        );
      }, [e.location, e.packageId, e.extras.join(","), i]);
      let d = l?.[e.date] || [],
        m = [
          ["Morning", d.filter((e) => e < "12:00")],
          ["Afternoon", d.filter((e) => e >= "12:00" && e < "17:00")],
          ["Evening", d.filter((e) => e >= "17:00")],
        ].filter(([, e]) => e.length);
      return (0, t.jsxs)("div", {
        children: [
          (0, t.jsx)(L, { eyebrow: "Schedule", title: "Pick a date & time" }),
          c &&
            (0, t.jsx)("p", {
              className: "text-sm text-red-400 mb-4",
              children: c,
            }),
          !l && !c && (0, t.jsx)(Y, {}),
          l &&
            (0, t.jsxs)(t.Fragment, {
              children: [
                (0, t.jsxs)("div", {
                  className: "flex items-center justify-between mb-3",
                  children: [
                    (0, t.jsx)(q, {
                      className: "mb-0",
                      children: (0, u.formatDay)(Object.keys(l)[0], {
                        month: "long",
                        year: "numeric",
                      }),
                    }),
                    (0, t.jsxs)("div", {
                      className: "flex gap-2",
                      children: [
                        (0, t.jsx)("button", {
                          disabled: i <= (0, u.shopToday)(),
                          onClick: () => n((0, u.addDays)(i, -14)),
                          className:
                            "text-xs text-zinc-400 disabled:opacity-30 px-2 py-1",
                          children: "← Earlier",
                        }),
                        (0, t.jsx)("button", {
                          onClick: () => n((0, u.addDays)(i, 14)),
                          className: "text-xs text-zinc-400 px-2 py-1",
                          children: "Later →",
                        }),
                      ],
                    }),
                  ],
                }),
                (0, t.jsx)("div", {
                  className:
                    "flex gap-2 overflow-x-auto pb-3 -mx-4 px-4 sm:mx-0 sm:px-0 snap-x",
                  children: Object.entries(l).map(([s, i]) => {
                    let n = e.date === s,
                      [l, r] = [
                        (0, u.formatDay)(s, { weekday: "short" }),
                        (0, u.formatDay)(s, { day: "numeric" }),
                      ];
                    return (0, t.jsxs)(
                      "button",
                      {
                        disabled: !i.length,
                        onClick: () => a({ date: s, time: "" }),
                        className: `snap-start shrink-0 w-16 rounded-xl border py-3 text-center transition-all disabled:opacity-25 ${n ? "border-[#F4B400] bg-[#F4B400] text-black" : "border-white/10 bg-[#1A1A1A] text-white"}`,
                        children: [
                          (0, t.jsx)("span", {
                            className:
                              "block text-[11px] uppercase tracking-wider opacity-70",
                            children: l,
                          }),
                          (0, t.jsx)("span", {
                            className: "block text-lg font-bold",
                            children: r,
                          }),
                        ],
                      },
                      s,
                    );
                  }),
                }),
                !e.date &&
                  (0, t.jsxs)("p", {
                    className: "text-sm text-zinc-400 mt-6",
                    children: [
                      "No open times in these two weeks. Try later dates or call ",
                      (0, t.jsx)("a", {
                        className: "text-[#F4B400]",
                        href: u.PHONE.href,
                        children: u.PHONE.label,
                      }),
                      ".",
                    ],
                  }),
                m.map(([s, i]) =>
                  (0, t.jsxs)(
                    "div",
                    {
                      className: "mt-6",
                      children: [
                        (0, t.jsx)(q, { children: s }),
                        (0, t.jsx)("div", {
                          className: "grid grid-cols-3 sm:grid-cols-4 gap-2",
                          children: i.map((s) =>
                            (0, t.jsx)(
                              "button",
                              {
                                onClick: () => a({ time: s }),
                                className: `rounded-xl border py-3 text-sm font-medium transition-all ${e.time === s ? "border-[#F4B400] bg-[#F4B400] text-black" : "border-white/10 bg-[#1A1A1A] text-white hover:border-[#F4B400]/50"}`,
                                children: (0, u.formatTime)(s),
                              },
                              s,
                            ),
                          ),
                        }),
                      ],
                    },
                    s,
                  ),
                ),
              ],
            }),
        ],
      });
    }
    function U({
      draft: e,
      update: a,
      cart: i,
      catalog: n,
      location: l,
      items: r,
      goTo: o,
    }) {
      let [m, x] = (0, s.useState)(!1),
        [p, b] = (0, s.useState)(""),
        [g, f] = (0, s.useState)({}),
        j = (t) => a({ customer: { ...e.customer, ...t } });
      async function w(t) {
        (t.preventDefault(), x(!0), b(""), f({}));
        try {
          let s = await u.api.checkout({
            location: e.location,
            vehicle_size: e.vehicle,
            package_id: e.packageId,
            upgraded_from: e.upgradedFrom,
            extra_ids: e.extras,
            date: e.date,
            time: e.time,
            customer: e.customer,
            vehicle_info: e.vehicleInfo,
            notes: e.notes,
            website: t.target.website.value,
            preview: u.storage.get("pineapple_preview") || void 0,
            source_url: window.location.href,
            ...(0, u.metaCookies)(),
          });
          (window.fbq &&
            window.fbq("track", "InitiateCheckout", {
              value: i.subtotal / 100,
              currency: "USD",
              num_items: i.lines.length,
            }),
            (window.location.href = s.checkout_url));
        } catch (e) {
          if ((x(!1), e instanceof u.ApiError && e.data.slot_taken)) {
            (a({ time: "" }), o("time"));
            return;
          }
          if (e instanceof u.ApiError && e.data.fallback)
            return void window.location.reload();
          (f(e.data?.fields || {}), b(e.message));
        }
      }
      return (0, t.jsxs)("form", {
        onSubmit: w,
        noValidate: !0,
        children: [
          (0, t.jsx)(L, { eyebrow: "Almost done", title: "Your details" }),
          (0, t.jsxs)("div", {
            className: "space-y-4 mb-8",
            children: [
              (0, t.jsx)(R, {
                label: "Full name",
                error: g.name,
                children: (0, t.jsx)("input", {
                  required: !0,
                  autoComplete: "name",
                  value: e.customer.name,
                  onChange: (e) => j({ name: e.target.value }),
                  className: D,
                }),
              }),
              (0, t.jsx)(R, {
                label: "Mobile phone",
                error: g.phone,
                children: (0, t.jsx)("input", {
                  required: !0,
                  type: "tel",
                  inputMode: "tel",
                  autoComplete: "tel",
                  value: e.customer.phone,
                  onChange: (e) => j({ phone: e.target.value }),
                  className: D,
                  placeholder: "(713) 555-0100",
                }),
              }),
              (0, t.jsx)(R, {
                label: "Email",
                error: g.email,
                children: (0, t.jsx)("input", {
                  required: !0,
                  type: "email",
                  inputMode: "email",
                  autoComplete: "email",
                  value: e.customer.email,
                  onChange: (e) => j({ email: e.target.value }),
                  className: D,
                }),
              }),
              (0, t.jsx)(R, {
                label: "Vehicle (optional)",
                children: (0, t.jsx)("input", {
                  value: e.vehicleInfo,
                  onChange: (e) => a({ vehicleInfo: e.target.value }),
                  className: D,
                  placeholder: "e.g. 2022 Toyota RAV4, white",
                }),
              }),
              (0, t.jsx)(R, {
                label: "Notes (optional)",
                children: (0, t.jsx)("textarea", {
                  rows: 2,
                  value: e.notes,
                  onChange: (e) => a({ notes: e.target.value }),
                  className: D,
                }),
              }),
              (0, t.jsx)("input", {
                name: "website",
                tabIndex: -1,
                autoComplete: "off",
                className: "hidden",
                "aria-hidden": !0,
              }),
            ],
          }),
          (0, t.jsxs)("div", {
            className:
              "rounded-2xl border border-white/10 bg-[#1A1A1A] p-5 mb-6",
            children: [
              (0, t.jsx)("p", {
                className: "text-white font-semibold",
                children: l?.name,
              }),
              (0, t.jsx)("p", {
                className: "text-zinc-500 text-xs mb-1",
                children: l?.address,
              }),
              (0, t.jsxs)("p", {
                className: "text-[#F4B400] text-sm font-medium mb-4",
                children: [
                  (0, u.formatDay)(e.date, {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  }),
                  " at ",
                  (0, u.formatTime)(e.time),
                ],
              }),
              (0, t.jsx)("ul", {
                className: "space-y-2 text-sm border-t border-white/10 pt-4",
                children: i.lines.map((s) =>
                  (0, t.jsxs)(
                    "li",
                    {
                      className: "flex justify-between gap-4 text-zinc-300",
                      children: [
                        (0, t.jsxs)("span", {
                          children: [
                            s.name,
                            s.id === e.packageId && e.upgradedFrom
                              ? (0, t.jsx)("span", {
                                  className: "text-[#F4B400] text-xs ml-2",
                                  children: "upgraded",
                                })
                              : null,
                          ],
                        }),
                        (0, t.jsx)("span", { children: (0, u.money)(s.price) }),
                      ],
                    },
                    s.id,
                  ),
                ),
              }),
              (0, t.jsxs)("dl", {
                className:
                  "mt-4 pt-4 border-t border-white/10 space-y-2 text-sm",
                children: [
                  (0, t.jsxs)("div", {
                    className: "flex justify-between text-white font-semibold",
                    children: [
                      (0, t.jsx)("dt", { children: "Total" }),
                      (0, t.jsx)("dd", { children: (0, u.money)(i.subtotal) }),
                    ],
                  }),
                  (0, t.jsxs)("div", {
                    className:
                      "flex justify-between text-[#F4B400] font-bold text-base",
                    children: [
                      (0, t.jsxs)("dt", {
                        children: [
                          "Deposit due today (",
                          n.deposit_percent,
                          "%)",
                        ],
                      }),
                      (0, t.jsx)("dd", { children: (0, u.money)(i.deposit) }),
                    ],
                  }),
                  (0, t.jsxs)("div", {
                    className: "flex justify-between text-zinc-400",
                    children: [
                      (0, t.jsx)("dt", { children: "Remaining balance" }),
                      (0, t.jsx)("dd", { children: (0, u.money)(i.balance) }),
                    ],
                  }),
                ],
              }),
              n.balance_policy &&
                (0, t.jsxs)("p", {
                  className: "text-xs text-zinc-500 mt-3",
                  children: [
                    n.balance_policy,
                    " Your deposit is applied to the total.",
                  ],
                }),
              (0, t.jsx)("button", {
                type: "button",
                onClick: () => o("service"),
                className: "text-xs text-zinc-400 underline mt-3",
                children: "Change services",
              }),
            ],
          }),
          p &&
            (0, t.jsx)("p", {
              className: "text-sm text-red-400 mb-4",
              children: p,
            }),
          (0, t.jsxs)(H, {
            type: "submit",
            disabled: m,
            children: [
              m
                ? (0, t.jsx)(c.Loader2, { className: "w-4 h-4 animate-spin" })
                : (0, t.jsx)(h.Lock, { className: "w-4 h-4" }),
              "Pay ",
              (0, u.money)(i.deposit),
              " deposit",
            ],
          }),
          (0, t.jsxs)("p", {
            className:
              "flex items-center justify-center gap-1.5 text-xs text-zinc-500 mt-3",
            children: [
              (0, t.jsx)(d.ShieldCheck, { className: "w-3.5 h-3.5" }),
              " Secure payment by Stripe",
            ],
          }),
        ],
      });
    }
    let D =
      "w-full bg-[#1A1A1A] border border-white/10 rounded-xl px-4 py-3.5 text-base text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#F4B400] focus:ring-1 focus:ring-[#F4B400]/30 transition-all";
    function O({ children: e }) {
      return (0, t.jsx)("section", {
        className: "min-h-screen bg-zinc-950 pt-28 md:pt-32 pb-40",
        children: (0, t.jsx)("div", {
          className: "max-w-2xl mx-auto px-4 sm:px-6",
          children: e,
        }),
      });
    }
    function L({ eyebrow: e, title: s, sub: a }) {
      return (0, t.jsxs)("div", {
        className: "mb-8",
        children: [
          (0, t.jsxs)("div", {
            className: "flex items-center gap-3 mb-3",
            children: [
              (0, t.jsx)("span", { className: "w-6 h-px bg-[#F4B400]" }),
              (0, t.jsx)("span", {
                className:
                  "text-[#F4B400] text-xs font-bold tracking-[0.3em] uppercase",
                children: e,
              }),
            ],
          }),
          (0, t.jsx)("h1", {
            className:
              "text-2xl sm:text-3xl font-extrabold tracking-tight text-white",
            children: s,
          }),
          a &&
            (0, t.jsx)("p", {
              className: "text-sm text-zinc-400 font-light mt-2",
              children: a,
            }),
        ],
      });
    }
    function q({ children: e, className: s = "mb-3" }) {
      return (0, t.jsx)("p", {
        className: `text-xs font-medium text-zinc-500 tracking-widest uppercase ${s}`,
        children: e,
      });
    }
    function R({ label: e, error: s, children: a }) {
      return (0, t.jsxs)("label", {
        className: "block",
        children: [
          (0, t.jsx)("span", {
            className:
              "block text-xs font-medium text-zinc-500 tracking-widest uppercase mb-2",
            children: e,
          }),
          a,
          s &&
            (0, t.jsx)("span", {
              className: "block text-xs text-red-400 mt-1.5",
              children: s,
            }),
        ],
      });
    }
    function V({ selected: e, onClick: s, className: a = "", children: i }) {
      return (0, t.jsxs)("button", {
        type: "button",
        onClick: s,
        className: `relative rounded-2xl border p-4 sm:p-5 text-left transition-all ${e ? "border-[#F4B400] bg-[#F4B400]/5" : "border-white/10 bg-[#1A1A1A] hover:border-[#F4B400]/50"} ${a}`,
        children: [
          e &&
            (0, t.jsx)(l.Check, {
              className: "absolute top-3 right-3 w-4 h-4 text-[#F4B400]",
            }),
          i,
        ],
      });
    }
    function H({ children: e, className: s = "", ...a }) {
      return (0, t.jsx)("button", {
        type: "button",
        ...a,
        className: `w-full flex items-center justify-center gap-2 rounded-xl bg-[#F4B400] py-4 text-sm font-semibold text-black shadow-[0_0_20px_rgba(244,180,0,0.25)] hover:bg-white transition-all disabled:opacity-40 disabled:pointer-events-none ${s}`,
        children: e,
      });
    }
    function W({ cart: e, percent: i, children: n }) {
      let [l, r] = (0, s.useState)(!1);
      return ((0, s.useEffect)(() => r(!0), []), l)
        ? (0, a.createPortal)(
            (0, t.jsx)("div", {
              className:
                "fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-zinc-950/95 backdrop-blur-xl",
              style: { paddingBottom: "env(safe-area-inset-bottom)" },
              children: (0, t.jsxs)("div", {
                className:
                  "max-w-2xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-4",
                children: [
                  (0, t.jsxs)("div", {
                    className: "shrink-0",
                    children: [
                      (0, t.jsx)("p", {
                        className: "text-white font-bold text-lg leading-tight",
                        children: (0, u.money)(e.subtotal),
                      }),
                      (0, t.jsxs)("p", {
                        className: "text-zinc-400 text-xs",
                        children: [
                          (0, u.money)(e.deposit),
                          " deposit today (",
                          i,
                          "%)",
                        ],
                      }),
                    ],
                  }),
                  (0, t.jsx)("div", { className: "flex-1", children: n }),
                ],
              }),
            }),
            document.body,
          )
        : null;
    }
    function Y() {
      return (0, t.jsx)("div", {
        className: "flex justify-center py-16",
        children: (0, t.jsx)(c.Loader2, {
          className: "w-6 h-6 text-[#F4B400] animate-spin",
        }),
      });
    }
  },
]);
