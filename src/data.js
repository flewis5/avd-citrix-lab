// ---- data.js ----
// 8/24 Elite AVD & Citrix Lab. Prices are list prices in US dollars, converted to pounds at PRICE_META.fx for UK users.
const PRICE_META = { checked: '7 December 2026', fx: 0.76, hours: 730, wkDays: 21.73, weDays: 8.69, egressFree: 100, res1: 36 };

// Regions, domains and the prices that differ by country.
const COUNTRIES = {
  uk: {
    key: 'uk', label: 'United Kingdom', short: 'UK', cur: 'GBP', adj: 'London', where: 'London', city2: 'Manchester', site: 'Reading', law: 'UK GDPR', tax: 'Prices exclude VAT.',
    tz: 'Europe/London', azTz: 'GMT Standard Time', tzShort: 'London time', rg: 'uks', dom: 'contoso.co.uk', abroad: 'outside the UK',
    az: { region: 'uksouth', name: 'UK South', pair: 'ukwest', pairName: 'UK West' },
    p: { Standard_D2s_v5: 0.111, Standard_D4s_v5: 0.222, Standard_D8s_v5: 0.444, Standard_D16s_v5: 0.888, Standard_D32s_v5: 1.776, Standard_E8s_v5: 0.592, Standard_E16s_v5: 1.184,
      Standard_NV6ads_A10_v5: 0.5675, Standard_NV12ads_A10_v5: 1.135, Standard_NV36ads_A10_v5: 4.0, files: 0.176, p10: 23.85, e10: 10.56 }
  },
  us: {
    key: 'us', label: 'United States', short: 'US', cur: 'USD', adj: 'US', where: 'New York', city2: 'Chicago', site: 'Boston', law: 'state privacy laws, and HIPAA for health data', tax: 'Prices exclude sales tax.',
    tz: 'America/New_York', azTz: 'Eastern Standard Time', tzShort: 'Eastern time', rg: 'eus', dom: 'contoso.com', abroad: 'outside the US',
    az: { region: 'eastus', name: 'East US', pair: 'westus', pairName: 'West US' },
    p: { Standard_D2s_v5: 0.096, Standard_D4s_v5: 0.192, Standard_D8s_v5: 0.384, Standard_D16s_v5: 0.768, Standard_D32s_v5: 1.536, Standard_E8s_v5: 0.504, Standard_E16s_v5: 1.008,
      Standard_NV6ads_A10_v5: 0.454, Standard_NV12ads_A10_v5: 0.908, Standard_NV36ads_A10_v5: 3.2, files: 0.16, p10: 19.71, e10: 9.60 }
  }
};
// Prices that are the same in both countries (USD).
const PRICES = { egress: 0.087, winVcpu: 0.046, mbPerHour: 67.5, citrix: 25 };

// Session host sizes: [API name, short name, family, vCPU, RAM GB, GPU memory GB or 0, note]
const SIZES = [
  ['Standard_D2s_v5', 'D2s v5', 'General purpose', 2, 8, 0, 'Too small to share: fine for one person'],
  ['Standard_D4s_v5', 'D4s v5', 'General purpose', 4, 16, 0, 'Small pools, or one power user'],
  ['Standard_D8s_v5', 'D8s v5', 'General purpose', 8, 32, 0, 'The usual starting point for multi-session'],
  ['Standard_D16s_v5', 'D16s v5', 'General purpose', 16, 64, 0, 'Bigger pools: fewer hosts to patch'],
  ['Standard_D32s_v5', 'D32s v5', 'General purpose', 32, 128, 0, 'Large: losing one host hits many users'],
  ['Standard_E8s_v5', 'E8s v5', 'Memory optimised', 8, 64, 0, 'Twice the memory of a D8s: browsers and Teams'],
  ['Standard_E16s_v5', 'E16s v5', 'Memory optimised', 16, 128, 0, 'Memory-hungry apps at scale'],
  ['Standard_NV6ads_A10_v5', 'NV6ads A10 v5', 'GPU: one sixth of an NVIDIA A10', 6, 55, 4, '2D design, light CAD'],
  ['Standard_NV12ads_A10_v5', 'NV12ads A10 v5', 'GPU: one third of an NVIDIA A10', 12, 110, 8, 'CAD and 3D for a few users'],
  ['Standard_NV36ads_A10_v5', 'NV36ads A10 v5', 'GPU: a whole NVIDIA A10', 36, 440, 24, 'Heavy 3D, or a shared GPU host']
];
const SIZE = api => { const s = SIZES.find(x => x[0] === api) || SIZES[2]; return { api: s[0], name: s[1], fam: s[2], vcpu: s[3], ram: s[4], vram: s[5], note: s[6] }; };

// Microsoft's multi-session guidance (users per vCPU), plus this lab's memory rule of thumb (GB per user).
const WORK = {
  light: { t: 'Light', upv: 6, ram: 1, who: 'Data entry, a call centre app or one line-of-business app', ex: 'Call centre, reception, warehouse' },
  medium: { t: 'Medium', upv: 4, ram: 1.5, who: 'Office, Edge, Teams and a few business apps', ex: 'Office staff, consultants, finance teams' },
  heavy: { t: 'Heavy', upv: 2, ram: 3, who: 'Many apps at once, big spreadsheets, Power BI, light development', ex: 'Analysts, engineers, developers' },
  power: { t: 'Power', upv: 1, ram: 5, who: 'Development, data work, photo and video editing', ex: 'Developers, data scientists' },
  gpu: { t: 'Graphics', upv: 1, ram: 5, vram: 2, who: 'CAD, 3D and video on a GPU', ex: 'Architects, designers, CAD engineers' }
};
const PATTERNS = {
  office: { t: 'Office hours', s: 'Monday to Friday, one main shift', we: 0.04 },
  extended: { t: 'Long days', s: 'Two shifts, early to late, some weekend work', we: 0.3 },
  allday: { t: '24/7', s: 'Round the clock, like a contact centre or hospital', we: 0.85 }
};
const PHASES = { up: 'Ramp-up', peak: 'Peak', down: 'Ramp-down', off: 'Off-peak' };

const DESIGN_DEFAULT = { users: 40, conc: 85, work: 'medium', pat: 'office', start: 8, end: 18, pool: 'pooled', size: 'Standard_D8s_v5', psize: 'Standard_D4s_v5', head: 20, maxs: 0, spare: true, auto: true, svmoc: false, prof: 15, disk: 'premium', os: 'win11', rampMin: 20, rampThr: 60, downMin: 10, downThr: 90 };

// Words used across the lab.
const PROD = { avd: 'Azure Virtual Desktop', cx: 'Citrix DaaS', w365: 'Windows 365' };

const SOURCES = [
  ['VM prices, UK South (Linux rate, which Windows 11 multi-session hosts are billed at)', 'Azure Retail Prices API', 'https://prices.azure.com/api/retail/prices?$filter=armRegionName%20eq%20%27uksouth%27%20and%20productName%20eq%20%27Virtual%20Machines%20Dsv5%20Series%27', 'uk'],
  ['VM prices, East US', 'Azure Linux virtual machines pricing', 'https://azure.microsoft.com/en-us/pricing/details/virtual-machines/linux/', 'us'],
  ['Azure Files premium (SSD) for FSLogix, UK South: $0.176 per GiB a month (provisioned v1, LRS)', 'Azure Retail Prices API', 'https://prices.azure.com/api/retail/prices?$filter=armRegionName%20eq%20%27uksouth%27%20and%20serviceName%20eq%20%27Storage%27', 'uk'],
  ['Azure Files premium (SSD), East US: $0.16 per GiB a month (provisioned v1); provisioned v2 from about $0.10', 'Microsoft Learn: estimate Azure Files costs', 'https://learn.microsoft.com/azure/storage/files/file-estimate-cost', 'us'],
  ['Managed disk prices (P10 Premium SSD, E10 Standard SSD)', 'Azure managed disks pricing', 'https://azure.microsoft.com/en-gb/pricing/details/managed-disks/', 'both'],
  ['Data out to the internet: first 100 GB a month free, then $0.087 per GB', 'Azure bandwidth pricing', 'https://azure.microsoft.com/en-gb/pricing/details/bandwidth/', 'both'],
  ['Which licences include Azure Virtual Desktop access', 'Azure Virtual Desktop pricing', 'https://azure.microsoft.com/en-gb/pricing/details/virtual-desktop/', 'both'],
  ['Licensing, external users and per-user access pricing', 'Microsoft Learn: licensing Azure Virtual Desktop', 'https://learn.microsoft.com/azure/virtual-desktop/licensing', 'both'],
  ['Users per vCPU for light, medium, heavy and power workloads', 'Microsoft Learn: session host VM sizing guidelines', 'https://learn.microsoft.com/windows-server/remote/remote-desktop-services/virtual-machine-recs', 'both'],
  ['Citrix subscriptions: roughly $25 to $40 a user a month, 100-user minimum for direct customers (reported, using Vendr data)', 'Nerdio: Citrix price increases in 2026', 'https://getnerdio.com/blog/citrix-price-increase/', 'both'],
  ['Citrix file-based licensing retired on 15 April 2026 (License Activation Service)', 'Citrix: License Activation Service', 'https://support.citrix.com/external/article/CTX695107/license-activation-service-replacing-our.html', 'both'],
  ['Remote Desktop client (MSI) reached end of support on 27 March 2026: use Windows App', 'Microsoft Learn: Remote Desktop client', 'https://learn.microsoft.com/previous-versions/remote-desktop-client/overview', 'both']
];
