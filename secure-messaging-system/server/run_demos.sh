#!/bin/bash

echo "======================================================================"
echo "SECURITY DEMONSTRATION SUITE"
echo "Secure End-to-End Encrypted Messaging System"
echo "======================================================================"
echo ""
echo "This suite demonstrates various security attacks and how our system"
echo "protects against them."
echo ""
echo "Available Demonstrations:"
echo "  1. MITM Attack (Man-in-the-Middle)"
echo "  2. Replay Attack"
echo "  3. Run All Demos"
echo "  4. Exit"
echo ""
read -p "Select demo (1-4): " choice

case $choice in
  1)
    echo ""
    echo "Running MITM Attack Demonstration..."
    echo ""
    node demos/mitm_attack_demo.js
    ;;
  2)
    echo ""
    echo "Running Replay Attack Demonstration..."
    echo ""
    node demos/replay_attack_demo.js
    ;;
  3)
    echo ""
    echo "Running All Demonstrations..."
    echo ""
    echo "======================================================================"
    echo "DEMO 1: MITM ATTACK"
    echo "======================================================================"
    node demos/mitm_attack_demo.js
    echo ""
    echo ""
    echo "======================================================================"
    echo "DEMO 2: REPLAY ATTACK"
    echo "======================================================================"
    node demos/replay_attack_demo.js
    ;;
  4)
    echo "Exiting..."
    exit 0
    ;;
  *)
    echo "Invalid choice. Exiting..."
    exit 1
    ;;
esac

echo ""
echo "======================================================================"
echo "Demonstration Complete!"
echo "======================================================================"
echo ""
echo "To view security logs from the running application:"
echo "  tail -f logs/security_audit.log"
echo ""
