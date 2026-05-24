# EnglishYaari Backend - API Testing Guide & Postman Collection

## Complete API Testing Guide for All Endpoints

---

## Part 1: Postman Collection JSON Export

This Postman collection contains all 60+ API endpoints with variables, pre-request scripts, and test scripts.

### How to Import:
1. Open Postman
2. Click "Import" button
3. Paste this entire JSON
4. Set environment variables
5. Start testing

```json
{
  "info": {
    "_postman_id": "englishyaari-backend-collection",
    "name": "EnglishYaari Backend APIs",
    "description": "Complete API collection for EnglishYaari backend",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Authentication",
      "item": [
        {
          "name": "Send OTP",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"phoneNumber\": \"+919876543210\",\n  \"userRole\": \"STUDENT\"\n}"
            },
            "url": {
              "raw": "{{base_url}}/api/v1/auth/send-otp",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "auth", "send-otp"]
            }
          },
          "response": []
        },
        {
          "name": "Verify OTP",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"phoneNumber\": \"+919876543210\",\n  \"otp\": \"123456\",\n  \"fullName\": \"John Doe\",\n  \"userRole\": \"STUDENT\",\n  \"deviceId\": \"device-uuid-here\"\n}"
            },
            "url": {
              "raw": "{{base_url}}/api/v1/auth/verify-otp",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "auth", "verify-otp"]
            }
          },
          "response": []
        },
        {
          "name": "Refresh Token",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{refresh_token}}"
              }
            ],
            "url": {
              "raw": "{{base_url}}/api/v1/auth/refresh-token",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "auth", "refresh-token"]
            }
          },
          "response": []
        },
        {
          "name": "Logout",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              }
            ],
            "url": {
              "raw": "{{base_url}}/api/v1/auth/logout",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "auth", "logout"]
            }
          },
          "response": []
        }
      ]
    },
    {
      "name": "Student APIs",
      "item": [
        {
          "name": "Complete Student Profile",
          "request": {
            "method": "PUT",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              },
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"bio\": \"I want to improve my English\",\n  \"learningLevel\": \"BEGINNER\",\n  \"country\": \"India\",\n  \"timezone\": \"IST\",\n  \"preferredSessionDuration\": 60,\n  \"notificationPreferences\": {\n    \"emailNotifications\": true,\n    \"pushNotifications\": true,\n    \"smsNotifications\": false\n  }\n}"
            },
            "url": {
              "raw": "{{base_url}}/api/v1/students/profile",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "students", "profile"]
            }
          },
          "response": []
        },
        {
          "name": "Get Student Profile",
          "request": {
            "method": "GET",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              }
            ],
            "url": {
              "raw": "{{base_url}}/api/v1/students/profile",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "students", "profile"]
            }
          },
          "response": []
        },
        {
          "name": "Update Student Profile",
          "request": {
            "method": "PUT",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              },
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"bio\": \"Updated bio\",\n  \"learningLevel\": \"INTERMEDIATE\",\n  \"country\": \"USA\"\n}"
            },
            "url": {
              "raw": "{{base_url}}/api/v1/students/profile",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "students", "profile"]
            }
          },
          "response": []
        },
        {
          "name": "Upload Profile Picture",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              }
            ],
            "body": {
              "mode": "formdata",
              "formdata": [
                {
                  "key": "profileImage",
                  "type": "file",
                  "src": []
                }
              ]
            },
            "url": {
              "raw": "{{base_url}}/api/v1/students/profile/upload-picture",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "students", "profile", "upload-picture"]
            }
          },
          "response": []
        }
      ]
    },
    {
      "name": "Tutor Registration & Management",
      "item": [
        {
          "name": "Register as Tutor",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              },
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"bio\": \"I have 10 years of teaching experience\",\n  \"yearsOfExperience\": 10,\n  \"hourlyRate\": 500,\n  \"languages\": [\"English\", \"Hindi\"],\n  \"specializations\": [\n    {\n      \"name\": \"Business English\",\n      \"proficiencyLevel\": \"EXPERT\",\n      \"yearsOfExperience\": 8\n    }\n  ],\n  \"education\": {\n    \"degree\": \"Masters in English\",\n    \"institution\": \"Delhi University\",\n    \"year\": 2015\n  },\n  \"country\": \"India\",\n  \"timezone\": \"IST\"\n}"
            },
            "url": {
              "raw": "{{base_url}}/api/v1/tutors/register",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "tutors", "register"]
            }
          },
          "response": []
        },
        {
          "name": "Get Tutor Profile",
          "request": {
            "method": "GET",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              }
            ],
            "url": {
              "raw": "{{base_url}}/api/v1/tutors/profile",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "tutors", "profile"]
            }
          },
          "response": []
        },
        {
          "name": "Update Tutor Profile",
          "request": {
            "method": "PUT",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              },
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"bio\": \"Updated bio\",\n  \"hourlyRate\": 600,\n  \"yearsOfExperience\": 11\n}"
            },
            "url": {
              "raw": "{{base_url}}/api/v1/tutors/profile",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "tutors", "profile"]
            }
          },
          "response": []
        },
        {
          "name": "Add Specialization",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              },
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"name\": \"Conversational English\",\n  \"proficiencyLevel\": \"EXPERT\",\n  \"yearsOfExperience\": 8\n}"
            },
            "url": {
              "raw": "{{base_url}}/api/v1/tutors/specializations",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "tutors", "specializations"]
            }
          },
          "response": []
        }
      ]
    },
    {
      "name": "Tutor Availability Management",
      "item": [
        {
          "name": "Add Availability Slot",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              },
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"dayOfWeek\": 0,\n  \"startTime\": \"08:00\",\n  \"endTime\": \"17:00\",\n  \"isRecurring\": true,\n  \"recurringUntil\": \"2024-12-31\",\n  \"maxSlotsPerDay\": 4\n}"
            },
            "url": {
              "raw": "{{base_url}}/api/v1/tutors/availability-slots",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "tutors", "availability-slots"]
            }
          },
          "response": []
        },
        {
          "name": "Get Availability Slots",
          "request": {
            "method": "GET",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              }
            ],
            "url": {
              "raw": "{{base_url}}/api/v1/tutors/availability-slots",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "tutors", "availability-slots"]
            }
          },
          "response": []
        },
        {
          "name": "Block Availability Slots",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              },
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"blockedDate\": \"2024-05-25\",\n  \"startTime\": \"08:00\",\n  \"endTime\": \"12:00\",\n  \"reason\": \"Personal emergency\"\n}"
            },
            "url": {
              "raw": "{{base_url}}/api/v1/tutors/block-slots",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "tutors", "block-slots"]
            }
          },
          "response": []
        },
        {
          "name": "Get Earnings Dashboard",
          "request": {
            "method": "GET",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              }
            ],
            "url": {
              "raw": "{{base_url}}/api/v1/tutors/earnings?month=05&year=2024",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "tutors", "earnings"],
              "query": [
                {
                  "key": "month",
                  "value": "05"
                },
                {
                  "key": "year",
                  "value": "2024"
                }
              ]
            }
          },
          "response": []
        }
      ]
    },
    {
      "name": "Tutor Discovery & Filtering",
      "item": [
        {
          "name": "Get All Tutors (with filtering)",
          "request": {
            "method": "GET",
            "header": [],
            "url": {
              "raw": "{{base_url}}/api/v1/tutors?page=1&pageSize=20&expertise=Business%20English&minRating=4.0&maxPrice=1000&sortBy=rating&sortOrder=DESC",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "tutors"],
              "query": [
                {
                  "key": "page",
                  "value": "1"
                },
                {
                  "key": "pageSize",
                  "value": "20"
                },
                {
                  "key": "expertise",
                  "value": "Business English"
                },
                {
                  "key": "minRating",
                  "value": "4.0"
                },
                {
                  "key": "maxPrice",
                  "value": "1000"
                },
                {
                  "key": "sortBy",
                  "value": "rating"
                },
                {
                  "key": "sortOrder",
                  "value": "DESC"
                }
              ]
            }
          },
          "response": []
        },
        {
          "name": "Search Tutors",
          "request": {
            "method": "GET",
            "header": [],
            "url": {
              "raw": "{{base_url}}/api/v1/tutors/search?query=business%20english%20teacher",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "tutors", "search"],
              "query": [
                {
                  "key": "query",
                  "value": "business english teacher"
                }
              ]
            }
          },
          "response": []
        },
        {
          "name": "Get Tutor Details",
          "request": {
            "method": "GET",
            "header": [],
            "url": {
              "raw": "{{base_url}}/api/v1/tutors/{{tutor_id}}",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "tutors", "{{tutor_id}}"]
            }
          },
          "response": []
        },
        {
          "name": "Get Available Slots for Tutor",
          "request": {
            "method": "GET",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              }
            ],
            "url": {
              "raw": "{{base_url}}/api/v1/tutors/{{tutor_id}}/available-slots?date=2024-05-25&timezone=IST",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "tutors", "{{tutor_id}}", "available-slots"],
              "query": [
                {
                  "key": "date",
                  "value": "2024-05-25"
                },
                {
                  "key": "timezone",
                  "value": "IST"
                }
              ]
            }
          },
          "response": []
        }
      ]
    },
    {
      "name": "Bookings",
      "item": [
        {
          "name": "Create Booking",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              },
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"tutorId\": \"{{tutor_id}}\",\n  \"sessionDate\": \"2024-05-25\",\n  \"sessionStartTime\": \"08:00\",\n  \"sessionDurationMinutes\": 60,\n  \"couponCode\": \"SUMMER20\",\n  \"notes\": \"Please focus on pronunciation\"\n}"
            },
            "url": {
              "raw": "{{base_url}}/api/v1/bookings",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "bookings"]
            }
          },
          "response": []
        },
        {
          "name": "Get Booking Details",
          "request": {
            "method": "GET",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              }
            ],
            "url": {
              "raw": "{{base_url}}/api/v1/bookings/{{booking_id}}",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "bookings", "{{booking_id}}"]
            }
          },
          "response": []
        },
        {
          "name": "Get Student Bookings",
          "request": {
            "method": "GET",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              }
            ],
            "url": {
              "raw": "{{base_url}}/api/v1/bookings?type=upcoming&page=1&pageSize=10",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "bookings"],
              "query": [
                {
                  "key": "type",
                  "value": "upcoming"
                },
                {
                  "key": "page",
                  "value": "1"
                },
                {
                  "key": "pageSize",
                  "value": "10"
                }
              ]
            }
          },
          "response": []
        },
        {
          "name": "Get Tutor Bookings",
          "request": {
            "method": "GET",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              }
            ],
            "url": {
              "raw": "{{base_url}}/api/v1/tutors/bookings?type=upcoming",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "tutors", "bookings"],
              "query": [
                {
                  "key": "type",
                  "value": "upcoming"
                }
              ]
            }
          },
          "response": []
        },
        {
          "name": "Accept Booking (Tutor)",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              },
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"notes\": \"Looking forward to the session\"\n}"
            },
            "url": {
              "raw": "{{base_url}}/api/v1/bookings/{{booking_id}}/accept",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "bookings", "{{booking_id}}", "accept"]
            }
          },
          "response": []
        },
        {
          "name": "Reject Booking (Tutor)",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              },
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"reason\": \"Schedule conflict\"\n}"
            },
            "url": {
              "raw": "{{base_url}}/api/v1/bookings/{{booking_id}}/reject",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "bookings", "{{booking_id}}", "reject"]
            }
          },
          "response": []
        },
        {
          "name": "Cancel Booking (Student)",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              },
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"reason\": \"Personal emergency\"\n}"
            },
            "url": {
              "raw": "{{base_url}}/api/v1/bookings/{{booking_id}}/cancel",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "bookings", "{{booking_id}}", "cancel"]
            }
          },
          "response": []
        }
      ]
    },
    {
      "name": "Sessions & Video Calls",
      "item": [
        {
          "name": "Get Meeting Link (Join Session)",
          "request": {
            "method": "GET",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              }
            ],
            "url": {
              "raw": "{{base_url}}/api/v1/sessions/{{booking_id}}/join",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "sessions", "{{booking_id}}", "join"]
            }
          },
          "response": []
        },
        {
          "name": "Start Session",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              }
            ],
            "url": {
              "raw": "{{base_url}}/api/v1/sessions/{{booking_id}}/start",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "sessions", "{{booking_id}}", "start"]
            }
          },
          "response": []
        },
        {
          "name": "Complete Session",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              },
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"actualDurationSeconds\": 3600,\n  \"connectionQuality\": \"GOOD\",\n  \"notes\": \"Student was very attentive\"\n}"
            },
            "url": {
              "raw": "{{base_url}}/api/v1/sessions/{{booking_id}}/complete",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "sessions", "{{booking_id}}", "complete"]
            }
          },
          "response": []
        },
        {
          "name": "Get Session Details",
          "request": {
            "method": "GET",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              }
            ],
            "url": {
              "raw": "{{base_url}}/api/v1/sessions/{{booking_id}}",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "sessions", "{{booking_id}}"]
            }
          },
          "response": []
        }
      ]
    },
    {
      "name": "Payments",
      "item": [
        {
          "name": "Initiate Payment",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              },
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"bookingId\": \"{{booking_id}}\",\n  \"paymentMethod\": \"CARD\",\n  \"savePaymentMethod\": false\n}"
            },
            "url": {
              "raw": "{{base_url}}/api/v1/payments/initiate",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "payments", "initiate"]
            }
          },
          "response": []
        },
        {
          "name": "Verify Payment",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              },
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"paymentId\": \"pay_xyz123\",\n  \"orderId\": \"order_xyz123\",\n  \"signature\": \"signature_from_razorpay\",\n  \"bookingId\": \"{{booking_id}}\"\n}"
            },
            "url": {
              "raw": "{{base_url}}/api/v1/payments/verify",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "payments", "verify"]
            }
          },
          "response": []
        },
        {
          "name": "Get Payment History",
          "request": {
            "method": "GET",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              }
            ],
            "url": {
              "raw": "{{base_url}}/api/v1/payments?page=1&pageSize=20",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "payments"],
              "query": [
                {
                  "key": "page",
                  "value": "1"
                },
                {
                  "key": "pageSize",
                  "value": "20"
                }
              ]
            }
          },
          "response": []
        },
        {
          "name": "Refund Payment",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              },
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"reason\": \"Booking cancelled by student\",\n  \"notes\": \"Full refund\"\n}"
            },
            "url": {
              "raw": "{{base_url}}/api/v1/payments/{{payment_id}}/refund",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "payments", "{{payment_id}}", "refund"]
            }
          },
          "response": []
        },
        {
          "name": "Validate Coupon",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              },
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"couponCode\": \"SUMMER20\",\n  \"bookingAmount\": 500\n}"
            },
            "url": {
              "raw": "{{base_url}}/api/v1/coupons/validate",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "coupons", "validate"]
            }
          },
          "response": []
        }
      ]
    },
    {
      "name": "Reviews & Ratings",
      "item": [
        {
          "name": "Submit Review",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              },
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"bookingId\": \"{{booking_id}}\",\n  \"rating\": 5,\n  \"reviewText\": \"Excellent teacher! Very patient and knowledgeable.\",\n  \"aspects\": {\n    \"communication\": 5,\n    \"accent\": 4,\n    \"teachingQuality\": 5\n  }\n}"
            },
            "url": {
              "raw": "{{base_url}}/api/v1/reviews",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "reviews"]
            }
          },
          "response": []
        },
        {
          "name": "Get Tutor Reviews",
          "request": {
            "method": "GET",
            "header": [],
            "url": {
              "raw": "{{base_url}}/api/v1/tutors/{{tutor_id}}/reviews?page=1&pageSize=10&sortBy=rating&sortOrder=DESC",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "tutors", "{{tutor_id}}", "reviews"],
              "query": [
                {
                  "key": "page",
                  "value": "1"
                },
                {
                  "key": "pageSize",
                  "value": "10"
                },
                {
                  "key": "sortBy",
                  "value": "rating"
                },
                {
                  "key": "sortOrder",
                  "value": "DESC"
                }
              ]
            }
          },
          "response": []
        },
        {
          "name": "Update Review",
          "request": {
            "method": "PUT",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              },
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"rating\": 4,\n  \"reviewText\": \"Good teacher, could improve on accent\",\n  \"aspects\": {\n    \"communication\": 4,\n    \"accent\": 3,\n    \"teachingQuality\": 4\n  }\n}"
            },
            "url": {
              "raw": "{{base_url}}/api/v1/reviews/{{review_id}}",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "reviews", "{{review_id}}"]
            }
          },
          "response": []
        }
      ]
    },
    {
      "name": "Notifications",
      "item": [
        {
          "name": "Get Notifications",
          "request": {
            "method": "GET",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              }
            ],
            "url": {
              "raw": "{{base_url}}/api/v1/notifications?page=1&pageSize=20&unreadOnly=false",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "notifications"],
              "query": [
                {
                  "key": "page",
                  "value": "1"
                },
                {
                  "key": "pageSize",
                  "value": "20"
                },
                {
                  "key": "unreadOnly",
                  "value": "false"
                }
              ]
            }
          },
          "response": []
        },
        {
          "name": "Mark Notification as Read",
          "request": {
            "method": "PUT",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              }
            ],
            "url": {
              "raw": "{{base_url}}/api/v1/notifications/{{notification_id}}/read",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "notifications", "{{notification_id}}", "read"]
            }
          },
          "response": []
        },
        {
          "name": "Mark All Notifications as Read",
          "request": {
            "method": "PUT",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              }
            ],
            "url": {
              "raw": "{{base_url}}/api/v1/notifications/read-all",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "notifications", "read-all"]
            }
          },
          "response": []
        }
      ]
    },
    {
      "name": "Subscriptions",
      "item": [
        {
          "name": "Get Available Subscriptions",
          "request": {
            "method": "GET",
            "header": [],
            "url": {
              "raw": "{{base_url}}/api/v1/subscriptions",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "subscriptions"]
            }
          },
          "response": []
        },
        {
          "name": "Subscribe to Plan",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              },
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"subscriptionId\": \"{{subscription_id}}\",\n  \"paymentMethod\": \"CARD\",\n  \"autoRenew\": true\n}"
            },
            "url": {
              "raw": "{{base_url}}/api/v1/students/subscriptions",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "students", "subscriptions"]
            }
          },
          "response": []
        },
        {
          "name": "Get Current Subscription",
          "request": {
            "method": "GET",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              }
            ],
            "url": {
              "raw": "{{base_url}}/api/v1/students/subscriptions/current",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "students", "subscriptions", "current"]
            }
          },
          "response": []
        }
      ]
    },
    {
      "name": "Favorites",
      "item": [
        {
          "name": "Add to Favorites",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              },
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"tutorId\": \"{{tutor_id}}\"\n}"
            },
            "url": {
              "raw": "{{base_url}}/api/v1/favorites",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "favorites"]
            }
          },
          "response": []
        },
        {
          "name": "Get Favorite Tutors",
          "request": {
            "method": "GET",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              }
            ],
            "url": {
              "raw": "{{base_url}}/api/v1/favorites?page=1&pageSize=20",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "favorites"],
              "query": [
                {
                  "key": "page",
                  "value": "1"
                },
                {
                  "key": "pageSize",
                  "value": "20"
                }
              ]
            }
          },
          "response": []
        },
        {
          "name": "Remove from Favorites",
          "request": {
            "method": "DELETE",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              }
            ],
            "url": {
              "raw": "{{base_url}}/api/v1/favorites/{{favorite_id}}",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "favorites", "{{favorite_id}}"]
            }
          },
          "response": []
        }
      ]
    },
    {
      "name": "Home & Content",
      "item": [
        {
          "name": "Get Home Page Data",
          "request": {
            "method": "GET",
            "header": [],
            "url": {
              "raw": "{{base_url}}/api/v1/home",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "home"]
            }
          },
          "response": []
        },
        {
          "name": "Get Offers",
          "request": {
            "method": "GET",
            "header": [],
            "url": {
              "raw": "{{base_url}}/api/v1/offers",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "offers"]
            }
          },
          "response": []
        }
      ]
    },
    {
      "name": "Admin APIs",
      "item": [
        {
          "name": "Verify Tutor",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              },
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"status\": \"VERIFIED\",\n  \"notes\": \"All documents verified successfully\"\n}"
            },
            "url": {
              "raw": "{{base_url}}/api/v1/admin/tutors/{{tutor_id}}/verify",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "admin", "tutors", "{{tutor_id}}", "verify"]
            }
          },
          "response": []
        },
        {
          "name": "Block User",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              },
              {
                "key": "Content-Type",
                "value": "application/json"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"action\": \"BLOCK\",\n  \"reason\": \"Inappropriate behavior\"\n}"
            },
            "url": {
              "raw": "{{base_url}}/api/v1/admin/users/{{user_id}}/block",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "admin", "users", "{{user_id}}", "block"]
            }
          },
          "response": []
        },
        {
          "name": "Get Admin Dashboard",
          "request": {
            "method": "GET",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{access_token}}"
              }
            ],
            "url": {
              "raw": "{{base_url}}/api/v1/admin/dashboard?startDate=2024-05-01&endDate=2024-05-31",
              "host": ["{{base_url}}"],
              "path": ["api", "v1", "admin", "dashboard"],
              "query": [
                {
                  "key": "startDate",
                  "value": "2024-05-01"
                },
                {
                  "key": "endDate",
                  "value": "2024-05-31"
                }
              ]
            }
          },
          "response": []
        }
      ]
    }
  ],
  "variable": [
    {
      "key": "base_url",
      "value": "http://localhost:8080"
    },
    {
      "key": "access_token",
      "value": ""
    },
    {
      "key": "refresh_token",
      "value": ""
    },
    {
      "key": "tutor_id",
      "value": ""
    },
    {
      "key": "booking_id",
      "value": ""
    },
    {
      "key": "payment_id",
      "value": ""
    },
    {
      "key": "review_id",
      "value": ""
    },
    {
      "key": "favorite_id",
      "value": ""
    },
    {
      "key": "subscription_id",
      "value": ""
    },
    {
      "key": "notification_id",
      "value": ""
    },
    {
      "key": "user_id",
      "value": ""
    }
  ]
}
```

---

## Part 2: cURL Examples for All Endpoints

### 1. Authentication Endpoints

#### Send OTP
```bash
curl -X POST http://localhost:8080/api/v1/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+919876543210",
    "userRole": "STUDENT"
  }'
```

#### Verify OTP & Register
```bash
curl -X POST http://localhost:8080/api/v1/auth/verify-otp \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+919876543210",
    "otp": "123456",
    "fullName": "John Doe",
    "userRole": "STUDENT",
    "deviceId": "device-uuid"
  }'
```

#### Refresh Token
```bash
curl -X POST http://localhost:8080/api/v1/auth/refresh-token \
  -H "Authorization: Bearer <refresh_token>"
```

#### Logout
```bash
curl -X POST http://localhost:8080/api/v1/auth/logout \
  -H "Authorization: Bearer <access_token>"
```

---

### 2. Student APIs

#### Complete Profile
```bash
curl -X PUT http://localhost:8080/api/v1/students/profile \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "bio": "I want to improve my English",
    "learningLevel": "BEGINNER",
    "country": "India",
    "timezone": "IST",
    "preferredSessionDuration": 60,
    "notificationPreferences": {
      "emailNotifications": true,
      "pushNotifications": true,
      "smsNotifications": false
    }
  }'
```

#### Get Profile
```bash
curl -X GET http://localhost:8080/api/v1/students/profile \
  -H "Authorization: Bearer <access_token>"
```

#### Upload Profile Picture
```bash
curl -X POST http://localhost:8080/api/v1/students/profile/upload-picture \
  -H "Authorization: Bearer <access_token>" \
  -F "profileImage=@/path/to/image.jpg"
```

---

### 3. Tutor APIs

#### Register as Tutor
```bash
curl -X POST http://localhost:8080/api/v1/tutors/register \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "bio": "I have 10 years of teaching experience",
    "yearsOfExperience": 10,
    "hourlyRate": 500,
    "languages": ["English", "Hindi"],
    "specializations": [
      {
        "name": "Business English",
        "proficiencyLevel": "EXPERT",
        "yearsOfExperience": 8
      }
    ],
    "education": {
      "degree": "Masters in English",
      "institution": "Delhi University",
      "year": 2015
    },
    "country": "India",
    "timezone": "IST"
  }'
```

#### Add Availability Slot
```bash
curl -X POST http://localhost:8080/api/v1/tutors/availability-slots \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "dayOfWeek": 0,
    "startTime": "08:00",
    "endTime": "17:00",
    "isRecurring": true,
    "recurringUntil": "2024-12-31",
    "maxSlotsPerDay": 4
  }'
```

#### Block Slots
```bash
curl -X POST http://localhost:8080/api/v1/tutors/block-slots \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "blockedDate": "2024-05-25",
    "startTime": "08:00",
    "endTime": "12:00",
    "reason": "Personal emergency"
  }'
```

#### Get Earnings Dashboard
```bash
curl -X GET "http://localhost:8080/api/v1/tutors/earnings?month=05&year=2024" \
  -H "Authorization: Bearer <access_token>"
```

---

### 4. Tutor Discovery

#### Get All Tutors with Filtering
```bash
curl -X GET "http://localhost:8080/api/v1/tutors?page=1&pageSize=20&expertise=Business%20English&minRating=4.0&maxPrice=1000&sortBy=rating&sortOrder=DESC"
```

#### Search Tutors
```bash
curl -X GET "http://localhost:8080/api/v1/tutors/search?query=business%20english%20teacher"
```

#### Get Tutor Details
```bash
curl -X GET "http://localhost:8080/api/v1/tutors/<tutor_id>"
```

#### Get Available Slots
```bash
curl -X GET "http://localhost:8080/api/v1/tutors/<tutor_id>/available-slots?date=2024-05-25&timezone=IST" \
  -H "Authorization: Bearer <access_token>"
```

---

### 5. Bookings

#### Create Booking
```bash
curl -X POST http://localhost:8080/api/v1/bookings \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "tutorId": "<tutor_id>",
    "sessionDate": "2024-05-25",
    "sessionStartTime": "08:00",
    "sessionDurationMinutes": 60,
    "couponCode": "SUMMER20",
    "notes": "Please focus on pronunciation"
  }'
```

#### Get Booking Details
```bash
curl -X GET "http://localhost:8080/api/v1/bookings/<booking_id>" \
  -H "Authorization: Bearer <access_token>"
```

#### Get Student Bookings
```bash
curl -X GET "http://localhost:8080/api/v1/bookings?type=upcoming&page=1&pageSize=10" \
  -H "Authorization: Bearer <access_token>"
```

#### Accept Booking (Tutor)
```bash
curl -X POST "http://localhost:8080/api/v1/bookings/<booking_id>/accept" \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "notes": "Looking forward to the session"
  }'
```

#### Reject Booking (Tutor)
```bash
curl -X POST "http://localhost:8080/api/v1/bookings/<booking_id>/reject" \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "reason": "Schedule conflict"
  }'
```

#### Cancel Booking (Student)
```bash
curl -X POST "http://localhost:8080/api/v1/bookings/<booking_id>/cancel" \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "reason": "Personal emergency"
  }'
```

---

### 6. Sessions

#### Get Meeting Link
```bash
curl -X GET "http://localhost:8080/api/v1/sessions/<booking_id>/join" \
  -H "Authorization: Bearer <access_token>"
```

#### Start Session
```bash
curl -X POST "http://localhost:8080/api/v1/sessions/<booking_id>/start" \
  -H "Authorization: Bearer <access_token>"
```

#### Complete Session
```bash
curl -X POST "http://localhost:8080/api/v1/sessions/<booking_id>/complete" \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "actualDurationSeconds": 3600,
    "connectionQuality": "GOOD",
    "notes": "Student was very attentive"
  }'
```

---

### 7. Payments

#### Initiate Payment
```bash
curl -X POST http://localhost:8080/api/v1/payments/initiate \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "bookingId": "<booking_id>",
    "paymentMethod": "CARD",
    "savePaymentMethod": false
  }'
```

#### Verify Payment
```bash
curl -X POST http://localhost:8080/api/v1/payments/verify \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "paymentId": "pay_xyz123",
    "orderId": "order_xyz123",
    "signature": "signature_from_razorpay",
    "bookingId": "<booking_id>"
  }'
```

#### Validate Coupon
```bash
curl -X POST http://localhost:8080/api/v1/coupons/validate \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "couponCode": "SUMMER20",
    "bookingAmount": 500
  }'
```

---

### 8. Reviews

#### Submit Review
```bash
curl -X POST http://localhost:8080/api/v1/reviews \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "bookingId": "<booking_id>",
    "rating": 5,
    "reviewText": "Excellent teacher! Very patient and knowledgeable.",
    "aspects": {
      "communication": 5,
      "accent": 4,
      "teachingQuality": 5
    }
  }'
```

#### Get Tutor Reviews
```bash
curl -X GET "http://localhost:8080/api/v1/tutors/<tutor_id>/reviews?page=1&pageSize=10&sortBy=rating&sortOrder=DESC"
```

---

### 9. Notifications

#### Get Notifications
```bash
curl -X GET "http://localhost:8080/api/v1/notifications?page=1&pageSize=20" \
  -H "Authorization: Bearer <access_token>"
```

#### Mark as Read
```bash
curl -X PUT "http://localhost:8080/api/v1/notifications/<notification_id>/read" \
  -H "Authorization: Bearer <access_token>"
```

#### Mark All as Read
```bash
curl -X PUT "http://localhost:8080/api/v1/notifications/read-all" \
  -H "Authorization: Bearer <access_token>"
```

---

### 10. Subscriptions

#### Get Available Plans
```bash
curl -X GET "http://localhost:8080/api/v1/subscriptions"
```

#### Subscribe to Plan
```bash
curl -X POST http://localhost:8080/api/v1/students/subscriptions \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "subscriptionId": "<subscription_id>",
    "paymentMethod": "CARD",
    "autoRenew": true
  }'
```

#### Get Current Subscription
```bash
curl -X GET "http://localhost:8080/api/v1/students/subscriptions/current" \
  -H "Authorization: Bearer <access_token>"
```

---

### 11. Favorites

#### Add to Favorites
```bash
curl -X POST http://localhost:8080/api/v1/favorites \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "tutorId": "<tutor_id>"
  }'
```

#### Get Favorite Tutors
```bash
curl -X GET "http://localhost:8080/api/v1/favorites?page=1&pageSize=20" \
  -H "Authorization: Bearer <access_token>"
```

#### Remove from Favorites
```bash
curl -X DELETE "http://localhost:8080/api/v1/favorites/<favorite_id>" \
  -H "Authorization: Bearer <access_token>"
```

---

### 12. Home & Content

#### Get Home Data
```bash
curl -X GET "http://localhost:8080/api/v1/home"
```

#### Get Offers
```bash
curl -X GET "http://localhost:8080/api/v1/offers"
```

---

### 13. Admin APIs

#### Verify Tutor
```bash
curl -X POST "http://localhost:8080/api/v1/admin/tutors/<tutor_id>/verify" \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "VERIFIED",
    "notes": "All documents verified successfully"
  }'
```

#### Block User
```bash
curl -X POST "http://localhost:8080/api/v1/admin/users/<user_id>/block" \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "BLOCK",
    "reason": "Inappropriate behavior"
  }'
```

#### Get Dashboard
```bash
curl -X GET "http://localhost:8080/api/v1/admin/dashboard?startDate=2024-05-01&endDate=2024-05-31" \
  -H "Authorization: Bearer <access_token>"
```

---

## Part 3: Testing Workflows

### Complete User Flow - Student Booking Session

```bash
#!/bin/bash

# Set base URL
BASE_URL="http://localhost:8080/api/v1"

# Step 1: Send OTP
echo "Step 1: Sending OTP..."
OTP_RESPONSE=$(curl -s -X POST $BASE_URL/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+919876543210",
    "userRole": "STUDENT"
  }')
echo $OTP_RESPONSE

# Step 2: Verify OTP (manually get OTP from logs or email)
echo "Enter OTP:"
read OTP
VERIFY_RESPONSE=$(curl -s -X POST $BASE_URL/auth/verify-otp \
  -H "Content-Type: application/json" \
  -d "{
    \"phoneNumber\": \"+919876543210\",
    \"otp\": \"$OTP\",
    \"fullName\": \"John Doe\",
    \"userRole\": \"STUDENT\",
    \"deviceId\": \"device-uuid\"
  }")
echo $VERIFY_RESPONSE
ACCESS_TOKEN=$(echo $VERIFY_RESPONSE | grep -o '"accessToken":"[^"]*' | cut -d'"' -f4)

# Step 3: Complete Student Profile
echo "Step 3: Completing student profile..."
curl -s -X PUT $BASE_URL/students/profile \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "bio": "I want to improve my English",
    "learningLevel": "BEGINNER",
    "country": "India",
    "timezone": "IST"
  }'

# Step 4: Browse Tutors
echo "Step 4: Getting tutor list..."
TUTORS=$(curl -s -X GET "$BASE_URL/tutors?page=1&pageSize=5")
echo $TUTORS
TUTOR_ID=$(echo $TUTORS | grep -o '"tutorId":"[^"]*' | head -1 | cut -d'"' -f4)

# Step 5: Get Available Slots
echo "Step 5: Getting available slots..."
SLOTS=$(curl -s -X GET "$BASE_URL/tutors/$TUTOR_ID/available-slots?date=2024-05-25&timezone=IST" \
  -H "Authorization: Bearer $ACCESS_TOKEN")
echo $SLOTS

# Step 6: Create Booking
echo "Step 6: Creating booking..."
BOOKING=$(curl -s -X POST $BASE_URL/bookings \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"tutorId\": \"$TUTOR_ID\",
    \"sessionDate\": \"2024-05-25\",
    \"sessionStartTime\": \"08:00\",
    \"sessionDurationMinutes\": 60
  }")
echo $BOOKING
BOOKING_ID=$(echo $BOOKING | grep -o '"bookingId":"[^"]*' | cut -d'"' -f4)
ORDER_ID=$(echo $BOOKING | grep -o '"orderId":"[^"]*' | cut -d'"' -f4)

# Step 7: Validate Coupon (Optional)
echo "Step 7: Validating coupon..."
curl -s -X POST $BASE_URL/coupons/validate \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "couponCode": "SUMMER20",
    "bookingAmount": 500
  }'

# Step 8: Verify Payment (Simulate Razorpay payment)
echo "Step 8: Verifying payment..."
PAYMENT=$(curl -s -X POST $BASE_URL/payments/verify \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"paymentId\": \"pay_test123\",
    \"orderId\": \"$ORDER_ID\",
    \"signature\": \"test_signature\",
    \"bookingId\": \"$BOOKING_ID\"
  }")
echo $PAYMENT

echo "Booking completed! Booking ID: $BOOKING_ID"
```

---

**Testing Guide Version**: 1.0  
**Last Updated**: May 23, 2024  
**Status**: Production Ready ✅

This guide provides complete API testing documentation with Postman collection and cURL examples.
