import docx2txt
import sys

def extract_text(file_path):
    try:
        text = docx2txt.process(file_path)
        return text
    except Exception as e:
        return f"Error processing {file_path}: {e}"

if __name__ == "__main__":
    files = [
        r"W:\The Office\Currently Working\TIC_Hackthon\tic-team_sentinel\read this , exclude in github\Rozgar_Sathi_Feature_Definition_Guide.docx",
        r"W:\The Office\Currently Working\TIC_Hackthon\tic-team_sentinel\read this , exclude in github\Rozgar_Sathi_Development_Planner (Repaired).docx"
    ]
    for file_path in files:
        print(f"--- START OF {file_path} ---")
        print(extract_text(file_path))
        print(f"--- END OF {file_path} ---")
