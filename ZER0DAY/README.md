# ZER0DAY · HackFusion 4.0

**Intelligent Agentic Grievance Redressal System**  
Piyush Bhavsar, Arjan Pathan and Shweta Kidile

[Technical README](02_Documentation/README.md) · [Install and run](06_Setup_Instructions/Installation_Guide.md) · [Docker backend](06_Setup_Instructions/Backend_Docker_Deployment.md) · [Vercel frontend](06_Setup_Instructions/Frontend_Vercel_Deployment.md) · [Test cases](04_Test_Cases/Test_Cases.pdf) · [Presentation](05_Presentation/Project_Presentation.pptx)

ZER0DAY is a civic grievance prototype for an illustrative Nanded workflow. Residents describe an issue in English, Hindi or Marathi, review the structured report and confirm it. Municipal staff triage cases, coordinate work, verify repairs and monitor overdue tasks. Each resident retains a private case reference even when several reports share an incident.

## Live demo

- [Citizen and staff frontend](https://hackfusion-two.vercel.app/)
- [Public transparency](https://hackfusion-two.vercel.app/transparency) and [public issues](https://hackfusion-two.vercel.app/public/issues) open without a staff account.
- [Backend API documentation](https://hackfusion-t3ai.onrender.com/docs) and [API health](https://hackfusion-t3ai.onrender.com/api/health)

### Staff demo access

| Panel | Demo login ID |
| --- | --- |
| [Reviewer](https://hackfusion-two.vercel.app/reviewer) | `reviewer.1@example.com` or `reviewer.2@example.com` |
| [Department Officer](https://hackfusion-two.vercel.app/department/work-orders) | `deptwater@example.com` if the Water Supply demo account has been provisioned |
| [Admin](https://hackfusion-two.vercel.app/admin) | Team-provisioned account with the admin role |
| [Super Admin](https://hackfusion-two.vercel.app/super-admin) | Team-provisioned account with the super-admin role |

The team provides passwords privately to authorized evaluators. Use the Reviewer panel for the human-review demonstration.

![System architecture](02_Documentation/Architecture_Diagram.png)

| Material | Location |
| --- | --- |
| Source | [Frontend](01_Source_Code/Frontend) · [Backend](01_Source_Code/Backend) · [Database](01_Source_Code/Database) · [Supporting files](01_Source_Code/Other_Files) |
| Documentation | [Project overview](02_Documentation/Project_Overview.pdf) · [Architecture](02_Documentation/Architecture_Diagram.png) · [Technical README](02_Documentation/README.md) |
| Demo | [Recorded walkthrough (3:27, MP4)](03_Demo/ZER0DAY_HackFusion_Demo.mp4) · [Demo notes](03_Demo/README.md) · [Screenshots](03_Demo/Screenshots) |
| Deployment | [Frontend](https://hackfusion-two.vercel.app/) · [Backend API](https://hackfusion-t3ai.onrender.com/docs) |
| Setup | [Installation](06_Setup_Instructions/Installation_Guide.md) · [Environment reference](06_Setup_Instructions/Environment_Configuration.md) · [Requirements](06_Setup_Instructions/Requirements.txt) |
| Evaluation | [Test cases](04_Test_Cases/Test_Cases.pdf) · [Sample test data](04_Test_Cases/Sample_Test_Data) |

