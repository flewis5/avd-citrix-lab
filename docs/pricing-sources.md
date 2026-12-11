# Prices and sources

Prices in the lab are public list prices in US dollars, checked on 7 December 2026. UK figures are shown in pounds, converted at £0.76 to the dollar, before VAT; US figures exclude sales tax. They are estimates: confirm in the Azure pricing calculator before you quote a client.

## Session hosts (pay as you go, Linux rate, per hour)

| Size | vCPU | Memory | GPU memory | UK South | East US |
|---|---|---|---|---|---|
| D2s v5 | 2 | 8 GB |  | $0.111 | $0.096 |
| D4s v5 | 4 | 16 GB |  | $0.222 | $0.192 |
| D8s v5 | 8 | 32 GB |  | $0.444 | $0.384 |
| D16s v5 | 16 | 64 GB |  | $0.888 | $0.768 |
| D32s v5 | 32 | 128 GB |  | $1.776 | $1.536 |
| E8s v5 | 8 | 64 GB |  | $0.592 | $0.504 |
| E16s v5 | 16 | 128 GB |  | $1.184 | $1.008 |
| NV6ads A10 v5 | 6 | 55 GB | 4 GB | $0.5675 | $0.454 |
| NV12ads A10 v5 | 12 | 110 GB | 8 GB | $1.135 | $0.908 |
| NV36ads A10 v5 | 36 | 440 GB | 24 GB | $4 | $3.2 |

Windows 11 Enterprise multi-session hosts are billed at these Linux rates, because eligible Microsoft 365 and Windows licences already cover Windows. Windows Server hosts add about $0.046 per vCPU an hour unless you use Azure Hybrid Benefit.

## Other prices

| Item | UK South | East US |
|---|---|---|
| P10 Premium SSD OS disk, a month | $23.85 | $19.71 |
| E10 Standard SSD OS disk, a month | $10.56 | $9.6 |
| Azure Files premium (provisioned v1, LRS), per GiB a month | $0.176 | $0.16 |
| Data out to the internet, per GB after the first 100 GB a month | $0.087 | $0.087 |
| 1-year reservation saving on compute (approximate) | 36% | 36% |
| Citrix subscription, per user a month (reported range, quote-based) | $25 to $40 | $25 to $40 |

## Sources

| Price or fact | Source |
|---|---|
| VM prices, UK South (Linux rate, which Windows 11 multi-session hosts are billed at) | [Azure Retail Prices API](https://prices.azure.com/api/retail/prices?$filter=armRegionName%20eq%20%27uksouth%27%20and%20productName%20eq%20%27Virtual%20Machines%20Dsv5%20Series%27) |
| VM prices, East US | [Azure Linux virtual machines pricing](https://azure.microsoft.com/en-us/pricing/details/virtual-machines/linux/) |
| Azure Files premium (SSD) for FSLogix, UK South: $0.176 per GiB a month (provisioned v1, LRS) | [Azure Retail Prices API](https://prices.azure.com/api/retail/prices?$filter=armRegionName%20eq%20%27uksouth%27%20and%20serviceName%20eq%20%27Storage%27) |
| Azure Files premium (SSD), East US: $0.16 per GiB a month (provisioned v1); provisioned v2 from about $0.10 | [Microsoft Learn: estimate Azure Files costs](https://learn.microsoft.com/azure/storage/files/file-estimate-cost) |
| Managed disk prices (P10 Premium SSD, E10 Standard SSD) | [Azure managed disks pricing](https://azure.microsoft.com/en-gb/pricing/details/managed-disks/) |
| Data out to the internet: first 100 GB a month free, then $0.087 per GB | [Azure bandwidth pricing](https://azure.microsoft.com/en-gb/pricing/details/bandwidth/) |
| Which licences include Azure Virtual Desktop access | [Azure Virtual Desktop pricing](https://azure.microsoft.com/en-gb/pricing/details/virtual-desktop/) |
| Licensing, external users and per-user access pricing | [Microsoft Learn: licensing Azure Virtual Desktop](https://learn.microsoft.com/azure/virtual-desktop/licensing) |
| Users per vCPU for light, medium, heavy and power workloads | [Microsoft Learn: session host VM sizing guidelines](https://learn.microsoft.com/windows-server/remote/remote-desktop-services/virtual-machine-recs) |
| Citrix subscriptions: roughly $25 to $40 a user a month, 100-user minimum for direct customers (reported, using Vendr data) | [Nerdio: Citrix price increases in 2026](https://getnerdio.com/blog/citrix-price-increase/) |
| Citrix file-based licensing retired on 15 April 2026 (License Activation Service) | [Citrix: License Activation Service](https://support.citrix.com/external/article/CTX695107/license-activation-service-replacing-our.html) |
| Remote Desktop client (MSI) reached end of support on 27 March 2026: use Windows App | [Microsoft Learn: Remote Desktop client](https://learn.microsoft.com/previous-versions/remote-desktop-client/overview) |
