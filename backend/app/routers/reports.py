from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from datetime import date, timedelta
from io import BytesIO
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

from app.database import get_db
from app.models import employees as models

router = APIRouter(tags=["Reports"])

@router.get("/reports/export/excel")
def export_excel_report(start_date: date, end_date: date, emp_id: int = None, db: Session = Depends(get_db)):
    # 1. Create Workbook
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Attendance Register"

    # --- STYLES ---
    # Header Style
    header_fill = PatternFill(start_color="1F2937", end_color="1F2937", fill_type="solid") # Dark Gray
    header_font = Font(bold=True, color="FFFFFF", size=10)
    
    # Status Colors (Backgrounds)
    fill_present = PatternFill(start_color="DCFCE7", end_color="DCFCE7", fill_type="solid") # Light Green
    font_present = Font(color="166534", bold=True)
    
    fill_absent = PatternFill(start_color="FEE2E2", end_color="FEE2E2", fill_type="solid") # Light Red
    font_absent = Font(color="991B1B", bold=True)
    
    fill_leave = PatternFill(start_color="FEF3C7", end_color="FEF3C7", fill_type="solid") # Light Orange
    font_leave = Font(color="92400E", bold=True)
    
    fill_weekend = PatternFill(start_color="F3F4F6", end_color="F3F4F6", fill_type="solid") # Light Gray (Sunday)

    center_align = Alignment(horizontal="center", vertical="center")
    thin_border = Border(left=Side(style='thin', color="D1D5DB"), 
                         right=Side(style='thin', color="D1D5DB"), 
                         top=Side(style='thin', color="D1D5DB"), 
                         bottom=Side(style='thin', color="D1D5DB"))

    # --- 2. GENERATE DATE RANGE COLUMNS ---
    # Calculate all dates between start and end
    delta = end_date - start_date
    date_list = [start_date + timedelta(days=i) for i in range(delta.days + 1)]

    # --- 3. FETCH DATA ---
    # Fetch Employees
    emp_query = db.query(models.Employee).filter(models.Employee.is_active == True)
    if emp_id:
        emp_query = emp_query.filter(models.Employee.id == emp_id)
    employees = emp_query.all()

    # Fetch Logs
    logs = db.query(models.Attendance).filter(
        models.Attendance.date >= start_date,
        models.Attendance.date <= end_date
    ).all()

    # Map Logs for O(1) Access: key=(emp_id, date_obj) -> val=status
    log_map = {}
    for log in logs:
        log_map[(log.employee_id, log.date)] = log.status

    # --- 4. BUILD HEADERS ---
    # Static Columns
    static_headers = ["ID", "Employee Name", "Designation"]
    current_col = 1
    
    for header in static_headers:
        cell = ws.cell(row=1, column=current_col, value=header)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = center_align
        ws.column_dimensions[get_column_letter(current_col)].width = 15
        current_col += 1

    # Date Columns (Dynamic)
    for d in date_list:
        # Format: 26/12
        date_str = d.strftime("%d/%m")
        cell = ws.cell(row=1, column=current_col, value=date_str)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = center_align
        
        # Adjust width for small date columns
        ws.column_dimensions[get_column_letter(current_col)].width = 6
        current_col += 1

    # Summary Headers
    summary_headers = ["Total (P)", "Total (A)", "Leaves"]
    for header in summary_headers:
        cell = ws.cell(row=1, column=current_col, value=header)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = center_align
        ws.column_dimensions[get_column_letter(current_col)].width = 10
        current_col += 1

    # --- 5. FILL DATA ROWS ---
    row_num = 2
    for emp in employees:
        # Col 1-3: Info
        ws.cell(row=row_num, column=1, value=emp.token_no).alignment = center_align
        ws.cell(row=row_num, column=2, value=emp.name).alignment = Alignment(horizontal="left", vertical="center")
        ws.cell(row=row_num, column=3, value=emp.designation).alignment = center_align

        # Counters
        p_count = 0
        a_count = 0
        l_count = 0

        # Loop through DATES (Columns)
        col_idx = 4 
        for d in date_list:
            cell = ws.cell(row=row_num, column=col_idx)
            cell.alignment = center_align
            cell.border = thin_border

            # Check if Weekend (Sunday)
            if d.weekday() == 6:
                cell.fill = fill_weekend
                cell.value = "H" # Holiday
            
            # Check Database Log
            status = log_map.get((emp.id, d))
            
            if status:
                if "Present" in status:
                    cell.value = "P"
                    cell.font = font_present
                    cell.fill = fill_present
                    p_count += 1
                elif "Absent" in status:
                    cell.value = "A"
                    cell.font = font_absent
                    cell.fill = fill_absent
                    a_count += 1
                elif "Leave" in status:
                    # Short codes for leaves
                    code = "L"
                    if "Sick" in status: code = "SL"
                    if "Casual" in status: code = "CL"
                    cell.value = code
                    cell.font = font_leave
                    cell.fill = fill_leave
                    l_count += 1
                elif "Short" in status:
                    cell.value = "SH"
                    cell.font = font_leave
                    cell.fill = fill_leave
            
            col_idx += 1

        # Fill Summary at the end
        ws.cell(row=row_num, column=col_idx, value=p_count).alignment = center_align
        ws.cell(row=row_num, column=col_idx+1, value=a_count).alignment = center_align
        ws.cell(row=row_num, column=col_idx+2, value=l_count).alignment = center_align

        row_num += 1

    # Freeze Panes (Header and Name columns visible while scrolling)
    ws.freeze_panes = "D2"

    # --- SAVE ---
    stream = BytesIO()
    wb.save(stream)
    stream.seek(0)
    
    # Filename format: Register_01-12-25_to_31-12-25.xlsx
    f_start = start_date.strftime("%d-%m-%y")
    f_end = end_date.strftime("%d-%m-%y")
    filename = f"Register_{f_start}_to_{f_end}.xlsx"
    
    return StreamingResponse(
        stream, 
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", 
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )