# CampusFind – Smart Campus Lost & Found Management System

**Project Code:** CD01  
**Project Type:** Web Application  
**Domain:** Campus Management / Web Development

## 📌 About the Project

CampusFind is a smart campus lost-and-found management system designed to help students and faculty members report, search for, and recover lost belongings within a college campus.

Currently, people often depend on WhatsApp groups, friends, department offices, or manual registers to find lost items. These methods can make it difficult to track information and connect lost items with their rightful owners.

CampusFind provides a centralized digital platform where users can report lost and found items, search for belongings, receive potential match suggestions, and submit ownership claims.

## 🎯 Problem Statement

Students and faculty members frequently lose personal belongings such as:

- ID cards
- Wallets
- Mobile phones
- Calculators
- Books and notebooks
- Keys and other personal accessories

Traditional lost-and-found methods lack centralized records, efficient searching, and a structured ownership verification process.

## 💡 Proposed Solution

CampusFind aims to simplify the recovery process through a centralized web application.

Users can:
- Report lost belongings.
- Report items they have found.
- Search for items using keywords and categories.
- View potential matches between lost and found reports.
- Submit ownership claims.
- Get assistance from administrators for verification and recovery.

## ✨ Key Features

### 1. User Authentication
Secure login and registration for students and faculty members.

### 2. Lost Item Reporting
Users can submit details about lost belongings, including:
- Item name
- Category
- Description
- Colour
- Date lost
- Location
- Item photograph

### 3. Found Item Reporting
Users can report belongings they have found by providing relevant item details and photographs.

### 4. Smart Search
Search and filter items based on:
- Item category
- Keywords
- Campus location
- Item description

### 5. Potential Match Detection
A weighted similarity algorithm compares lost and found reports using attributes such as:
- Item name
- Category
- Colour
- Description
- Location
- Date

The system suggests possible matches to help users identify their belongings.

**Note:** A match score indicates similarity, not confirmed ownership.

### 6. Ownership Verification
Users can submit claims and provide additional identifying details. Administrators can review claims before an item is returned.

### 7. Admin Dashboard
Administrators can manage reports, review ownership claims, monitor recovered items, and help prevent fraudulent claims.

## 🔄 System Workflow

1. A user reports a lost item.
2. Another user reports a found item.
3. The system compares the available item details.
4. Potential matches are suggested.
5. The owner submits an ownership claim.
6. An administrator verifies the claim.
7. The item is returned to its rightful owner.

## 🛠️ Proposed Technology Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend development |
| Tailwind CSS | User interface styling |
| Supabase | Backend services and authentication |
| PostgreSQL | Database management |
| Git & GitHub | Version control and collaboration |

## 🗄️ Proposed Database Structure

The system may include the following tables:

- **Users:** Stores user information and roles.
- **Lost_Items:** Stores lost-item reports.
- **Found_Items:** Stores found-item reports.
- **Claims:** Stores ownership claim details.
- **Admin:** Stores administrator-related information and permissions.

## 🧠 Matching Algorithm

CampusFind initially proposes a weighted similarity-based matching algorithm.

The algorithm compares the attributes of lost and found items and calculates a similarity score.

For example:

- Item name similarity
- Category match
- Colour match
- Description similarity
- Location similarity
- Date similarity

Based on the calculated score, the system can suggest potential matches to users.

Advanced AI-based image recognition and semantic matching may be introduced in future versions.

## 📊 Feasibility

| Feasibility | Explanation |
|---|---|
| Technical | Uses existing web technologies and does not require specialized hardware. |
| Economic | Can initially use open-source technologies and available free-tier services. |
| Operational | Students and faculty can access the application using existing devices. |
| Time | A basic MVP is estimated to require approximately 18–24 hours for a team familiar with the selected technologies. |

*These are preliminary estimates and require validation during implementation and testing.*

## 🔐 Security and Privacy

- Authentication for registered users.
- Role-based access for administrators.
- Restricted access to sensitive ownership information.
- Administrator-assisted claim verification.
- Avoid exposing private identifying details in public item listings.

## 🚀 Future Enhancements

- AI-based image recognition.
- Advanced semantic search.
- Real-time notifications.
- Email alerts for potential matches.
- Campus map integration.
- Mobile application support.
- Analytics dashboard for administrators.
- Multi-campus support.

## 🌟 Expected Impact

CampusFind aims to:

- Reduce the time required to locate lost belongings.
- Improve the chances of recovering lost items.
- Reduce dependence on scattered WhatsApp messages.
- Maintain centralized lost-and-found records.
- Provide a more organized and accountable recovery process.

## 📌 Project Status

**Status:** Proposed MVP / Development

The features and technology stack described above represent the proposed system. Implementation, integration, and testing will determine the final capabilities.

## 👩‍💻 Project Team

**Project Name:** CampusFind  
**Project Code:** CD01

---

**CampusFind – Making Lost Items Found Again!**
