# Sizing and autoscale

The method behind the lab's **Design and size** tab. Use it to size a pooled host pool, then prove it with a pilot and a month of monitoring.

## 1. Classify the workload

Microsoft's multi-session guidance gives the most users per vCPU. The lab adds a memory check, because Edge, Teams and Office often run a host out of memory before CPU.

| Workload | Typical users | Users per vCPU (most) | Memory per user (lab rule of thumb) |
|---|---|---|---|
| Light | Call centre, reception, warehouse | 6 | 1 GB |
| Medium | Office staff, consultants, finance teams | 4 | 1.5 GB |
| Heavy | Analysts, engineers, developers | 2 | 3 GB |
| Power | Developers, data scientists | 1 | 5 GB |
| Graphics | Architects, designers, CAD engineers | 1 | 5 GB, plus 2 GB of GPU memory |

## 2. Work out what one host can carry

- CPU: vCPUs × users per vCPU, less headroom (the lab uses 20%).
- Memory: (host memory − 4 GB for Windows) ÷ memory per user.
- GPU (graphics only): GPU memory ÷ GPU memory per user.
- The host carries the smallest of these. Set the host pool's **max session limit** to it: the limit is a ceiling, not free capacity.

| Size | vCPU | Memory | Medium users | Limited by | Heavy users | Limited by |
|---|---|---|---|---|---|---|
| D4s v5 | 4 | 16 GB | 8 | memory | 4 | memory |
| D8s v5 | 8 | 32 GB | 18 | memory | 9 | memory |
| D16s v5 | 16 | 64 GB | 40 | memory | 20 | memory |
| E8s v5 | 8 | 64 GB | 25 | CPU | 12 | CPU |
| E16s v5 | 16 | 128 GB | 51 | CPU | 25 | CPU |

Most designs use 8 or 16 vCPU hosts: big enough to share well, small enough that one failure or reboot affects few people. Many keep it to about 20 users a host.

## 3. Hosts for the peak, plus one

- Peak sessions = users × the share signed in at the busiest time (often 80 to 90% for office staff).
- Hosts = peak sessions ÷ users a host, rounded up.
- Add a spare host (N+1), so a failure or a patch reboot does not leave people without a desktop.

## 4. A scaling plan for the rest of the day

| Phase | When | What autoscale does |
|---|---|---|
| Ramp-up | An hour before work starts | Starts a minimum share of hosts (for example 20%), breadth-first, and starts more when running hosts pass the capacity threshold (for example 60%). |
| Peak | Working hours | Keeps enough hosts for the ramp-up threshold. Breadth-first gives everyone the most room. |
| Ramp-down | When people leave | Depth-first, a lower minimum (for example 10%) and a higher threshold (for example 90%). Stops empty hosts. Avoid forced logoff unless users are warned. |
| Off-peak | Nights and weekends | Runs the minimum. With Start VM on Connect, that can be nothing: the first person to connect starts a host. |

- The Azure Virtual Desktop service principal needs **Desktop Virtualization Power On Off Contributor** with the subscription as the scope.
- The schedule is read in the plan's time zone (GMT Standard Time for the UK, Eastern Standard Time for the US), with daylight saving.
- Set "stop hosts when" to no sessions at all, so disconnected users do not lose open work.

## 5. The bill

- Compute: host hours × the hourly price. Windows 11 Enterprise multi-session hosts are billed at the Linux rate, because the users' licences include Windows. VMs you build yourself need LicenseType Windows_Client for that.
- OS disks: billed all month, even when hosts are stopped (a P10 Premium SSD per host).
- FSLogix: Azure Files premium, provisioned at users × profile size plus about 20%.
- Data out: about 67.5 MB an hour of screen updates per user; the first 100 GB a month is free.

## Worked example: 40 office users

40 users, 85% at peak, medium workload, 08:00 to 18:00, D8s v5 hosts (18 users each), a spare host, 15 GB profiles. Prices checked 7 December 2026; UK figures converted at £0.76 to the dollar.

| Country | Option | Hosts | Host hours a month | A month | A user |
|---|---|---|---|---|---|
| UK | Pooled, 24/7 | 3 | 2190 | £918 | £22.96 |
| UK | Pooled, scaling plan | 3 | 1186 | £580 | £14.49 |
| UK | Pooled, scaling plan + Start VM on Connect | 3 | 882 | £477 | £11.93 |
| UK | Personal D4s v5, off when idle | 40 | 8044 | £2111 | £52.78 |
| US | Pooled, 24/7 | 3 | 2190 | $1053 | $26.33 |
| US | Pooled, scaling plan | 3 | 1186 | $668 | $16.69 |
| US | Pooled, scaling plan + Start VM on Connect | 3 | 882 | $551 | $13.77 |
| US | Personal D4s v5, off when idle | 40 | 8044 | $2371 | $59.27 |

A scaling plan roughly halves compute for an office-hours pool, and Start VM on Connect saves the hours a host would otherwise idle overnight. Personal desktops cost several times more per user because nobody shares the VMs.

Always load test with real users before go-live, and check memory and CPU in AVD Insights after the first month.
