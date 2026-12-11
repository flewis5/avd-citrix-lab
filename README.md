# 8/24 Elite AVD & Citrix Lab

An interactive lab for Azure Virtual Desktop multi-session hosts and Citrix DaaS: design and size a host pool, watch autoscale through a working day, decide when Citrix is the better choice, and build a lockdown policy that stops data leaving without flooding the help desk. Written for people moving from service desk and 2nd or 3rd line support into end-user computing and Modern Workplace roles.

It is one self-contained web page: open `index.html` in a browser, host it on GitHub Pages, or run it from a USB stick. Nothing connects to Azure, Entra ID, Intune or Citrix Cloud.

![The start page](docs/img/start.png)

## What is inside

| Tab | What you do |
|---|---|
| Start here | The architecture at a glance, your path through the lab, and progress. |
| VDI basics | Twelve short steps: virtual desktops, multi-session Windows, how a connection works (reverse connect, RDP Shortpath), pooled or personal, load balancing, FSLogix, identity, images, autoscale, where Citrix fits, lockdown layers. Interactive diagrams on every step. |
| Design and size | Users, workload and hours in; hosts, max session limit, a 24-hour autoscale chart and a monthly bill out. Uses Microsoft's users-per-vCPU guidance plus a memory check. |
| AVD or Citrix? | Twelve questions turn into a scored recommendation (AVD, Citrix DaaS or Windows 365) with the reasons. Eight cases where Citrix will be better than AVD, six where AVD wins, and a side-by-side comparison. |
| Lockdown | 26 settings in seven layers (sign-in, redirection, data protection, session limits, desktop, hosts and network, monitoring), six presets, fifteen leak and attack tests, the help desk calls each setting causes, and a policy pack to export: RDP properties, a golden image script, Intune and Group Policy paths, and the Citrix policy equivalents. |
| Console lab | Simulated set-up screens for a host pool, a scaling plan, FSLogix storage, Conditional Access, an Intune lockdown profile and Citrix DaaS. They start on realistic defaults, some unsafe: spot them, build it, then test it. |
| Script lab | A simulated PowerShell terminal that checks parameters, order and values: build AVD, autoscale and day-to-day jobs, lock down the golden image, and the Citrix DaaS SDK. |
| Costs | The same users priced six ways: 24/7, reserved, scaling plan, Start VM on Connect, personal desktops and Citrix DaaS. |
| Missions | Fifty client briefs from Starter to Advanced, checked live, with hints and worked solutions, plus twenty real-world fault tickets with the portal and PowerShell fix. |
| Academy and Interview prep | Seven short modules with quizzes, an AVD, Citrix and RDS translator, and twenty interview questions with model answers. |

Every price and region follows the country you pick: **UK** (UK South, pounds) or **US** (East US, dollars). There is a background colour setting, and the page follows your device's light or dark mode.

![The lockdown builder](docs/img/lockdown.png)

## Run it

- **Locally:** download the repo and open `index.html`.
- **GitHub Pages:** Settings > Pages > Deploy from a branch > `main`, folder `/ (root)`.
- **Change it:** edit the files in `src/`, then run `python3 build.py` to rebuild `index.html`.

```
src/
  data.js, data_lock.js, data_content.js   prices, sizes, lockdown controls, missions, tickets, academy
  calc.js                                  sizing, autoscale and cost model, lockdown scoring (pure functions)
  app.js, arch.js, basics.js, choose.js, lock.js, console.js, term.js   the views
  styles.css, shell.html
scripts/   real PowerShell for Azure, the golden image and Citrix (see scripts/README.md)
docs/      lockdown baseline, AVD or Citrix, sizing and autoscale, prices and sources
```

## Documents

- [Lockdown baseline](docs/lockdown-baseline.md): every setting, where it lives in AVD, Intune, Group Policy, the registry and Citrix, with presets, tests and help desk answers.
- [AVD or Citrix?](docs/avd-vs-citrix.md): when Citrix will be better, when AVD is, a comparison table, costs and the questions to ask a client.
- [Sizing and autoscale](docs/sizing-and-autoscale.md): the sizing method, scaling plan phases and a worked example.
- [Prices and sources](docs/pricing-sources.md): every price used, with links.

## Accuracy

Prices are public list prices checked on 7 December 2026, before VAT or sales tax and excluding licences. Citrix pricing is quote-based; the lab uses a reported range and lets you enter your own figure. Product facts (setting names, roles, limits) follow Microsoft Learn and Citrix documentation at the time of writing. Check the current documentation and the Azure pricing calculator before you rely on them for a client.

## Licence

Copyright 2026 Pitch & Create Limited, trading as 8/24 Elite IT Services. All rights reserved. See [LICENSE](LICENSE). Microsoft, Azure, Windows, Intune and Entra are trademarks of Microsoft. Citrix, NetScaler and HDX are trademarks of Cloud Software Group. This project is not affiliated with or endorsed by either company.
