from clients.endee_client import EndeeClient
import sys
import time

def verify():
    client = EndeeClient()
    print("Checking Endee connection...")
    for i in range(5):
        if client.health_check():
            print("✅ Endee is online!")
            return True
        print(f"Waiting for Endee... ({i+1}/5)")
        time.sleep(2)
    
    print("❌ Failed to connect to Endee.")
    return False

if __name__ == "__main__":
    if verify():
        sys.exit(0)
    else:
        sys.exit(1)
