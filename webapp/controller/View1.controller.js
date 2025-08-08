sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/m/Dialog",
	"sap/m/Button",
	"sap/m/MessageItem",  
	'sap/m/MessageView',  
	'sap/m/Bar',
	'sap/m/Title'
], function(Controller,JSONModel,Dialog,Button,MessageItem,MessageView,Bar,Title) {
    "use strict";

    return Controller.extend("com.tco.zess039zhasurpak.controller.View1", {
        onInit: function () {
			this._oBundle = this.getOwnerComponent().getModel("i18n").getResourceBundle();
            this._isErr = [];
			
			this.errorMsg = [];
            this.oBusy = new sap.m.BusyDialog();
			this.oBusy.setBusyIndicatorDelay(0);
			var oView = this.getView();

			var oModelConfig = new JSONModel({
                "enabled":false
            });
			oView.setModel(oModelConfig, "configMdl");  

			var oModel = new JSONModel();
			oView.setModel(oModel, "employeeMdl");  

			var oModelDocs = new JSONModel();
			oView.setModel(oModelDocs, "docMdl"); 

			var oModelInsti = new JSONModel();
			oView.setModel(oModelInsti, "instiMdl");  
            
			var oModelInp = new JSONModel({
            });
			oView.setModel(oModelInp, "formMdl");  

			var that = this;
			 this.oBusy.open();
			this.getOwnerComponent().getModel().read("/EmployeeSet('0000000')", {
                urlParameters: {
                    "$expand": "DependentsSet"
                },
				success: function(oData) {
					that.oBusy.close();
					oView.getModel("employeeMdl").setData(oData);                    
					oView.getModel("formMdl").setProperty("/Pernr",oData.Pernr);
				},
				error: function(oErr) {
					that.oBusy.close();
                    that.makeErrMsg(oErr);
				}
			});
            this.getOwnerComponent().getModel().read("/DocumentsSet", {
				success: function(oData) {
                    that.oBusy.close();
					oView.getModel("docMdl").setData(oData.results);
				},
				error: function() {
					that.oBusy.close();
                    that.makeErrMsg(oErr);
				}
			});
        },
        onChangeInput: function(oEvt){
            function isNumericString(value){
                const number = parseFloat(value);
                return !isNaN(number) ;
            }
            var sVal = oEvt.getSource().getValue();            
            var sId = oEvt.getSource().getId();
            if(!isNumericString(sVal)){
                oEvt.getSource().setValueState("Error");
                if(!this._isErr.includes(sId)){
                    this._isErr.push(sId);
                }
                return;
            }
            const parts =  sId.split("_");
            const pathInp = "/" + parts[1];
            var oObj = oEvt.getSource().getModel("docMdl").getObject(pathInp);
            if (oObj.ZzminCheck) {                
                if(Number(sVal) < Number(oObj.Zzmin) ){
                    oEvt.getSource().setValueState("Error");
                    if(!this._isErr.includes(sId)){
                        this._isErr.push(sId);
                    }
                    return;
                }
            }
            if (oObj.ZzmaxCheck) {                
                if(Number(sVal) > Number(oObj.Zzmax) ){
                    oEvt.getSource().setValueState("Error");                    
                    if(!this._isErr.includes(sId)){
                        this._isErr.push(sId);
                    }
                    return;
                }
                
            }
            oEvt.getSource().setValueState("None");
            var sIndex = this._isErr.indexOf(sId);
            if (sIndex > -1 ){
                this._isErr.splice(sIndex,1);
            }
            
        },
        onChangeAmt: function(oEvt){
            oEvt.getSource().setValueState("None");
        },
        onChangeFile: function(oEvt){
            oEvt.getSource().setValueState("None");
        },
        onChildChanged:function(oEvt){  
            oEvt.getSource().setValueState("None");          
            var lin = oEvt.getSource().getSelectedKey();
            var applText = oEvt.getSource().getSelectedItem().getText();
            this.getView().getModel("formMdl").setProperty("/ApplId",lin);
            this.getView().getModel("formMdl").setProperty("/ApplName",applText);
        },
        onCountryChange: function(oEvt){
            oEvt.getSource().setValueState("None");
            var that = this;
            var oView = this.getView();    
            var selKeyNum = oEvt.getSource().getSelectedKey(); 
            if(selKeyNum == "10")
            {
                var selKeyName = "Domestic";
            }       
            else
            {
                selKeyName = "International";
            }       
            this.getView().getModel("formMdl").setProperty("/Type",selKeyNum);
            this.getView().getModel("formMdl").setProperty("/TypeName",selKeyName);
// Enable University field and read data                    
            oView.byId("idInpUni").setEnabled(true);
            this.readInstituteInfo(selKeyNum);       
// Generate dynamic form for Upload docs
            this.generateDocForm(selKeyNum);
        },
        readInstituteInfo: function(selKeyNum){            
            var oView = this.getView(); 
            var oFilter = new sap.ui.model.Filter("Type",sap.ui.model.FilterOperator.EQ, selKeyNum);
			var aFilter = [oFilter];
            this.getOwnerComponent().getModel().read("/InstituteSet",
                {
                    filters:aFilter,                
                    success: function(oData) {
                        oView.getModel("instiMdl").setData(oData.results);
                    },
                    error: function(oErr){
                        that.oBusy.close();
                        that.makeErrMsg(oErr);
                    }
                });
        },
        onInstiChanged:function(oEvt){
            oEvt.getSource().setValueState("None");
            var instiKey = oEvt.getSource().getSelectedKey();
            this.getView().getModel("formMdl").setProperty("/Insti",instiKey);
        },
        onInstiSuggestSel:function(oEvt){
            var oObj = oEvt.getParameter("selectedItem").getBindingContext("instiMdl").getObject();
            this.getView().getModel("formMdl").setProperty("/LocationName",oObj.CountryName);
            this.getView().getModel("formMdl").setProperty("/Location",oObj.CountryCode);
        },
        onCountryChanged:function(oEvt){
            oEvt.getSource().setValueState("None");
            var toLowerCaseKey = oEvt.getSource().getSelectedKey();
            this.getView().getModel("formMdl").setProperty("/Location",locKey);
        },
        onSpecialityChanged:function(oEvt){
            oEvt.getSource().setValueState("None");
            var specialityKey = oEvt.getSource().getSelectedKey();
            this.getView().getModel("formMdl").setProperty("/Speciality",specialityKey);
        },
        onQualificationChanged:function(oEvt){
            oEvt.getSource().setValueState("None");
            var qualKey = oEvt.getSource().getSelectedKey();
            this.getView().getModel("formMdl").setProperty("/Qualification",qualKey);
        },
        onSelApplicantChange:function(oEvt){
            var applKey = oEvt.getSource().getSelectedKey();
            var applText = oEvt.getSource().getSelectedItem().getText();
            this.getView().getModel("formMdl").setProperty("/ApplType",applKey);
            this.getView().getModel("formMdl").setProperty("/ApplTypeName",applText);
        },
        generateDocForm: function(selKeyNum){
            var that = this;
            var oView = this.getView(); 
            var docUplodList = oView.byId("documentForm");
            docUplodList.destroyContent();      
            this._isErr = [];
            var docData = oView.getModel("docMdl").getData();
            this.fileUploadArray = [];
            var itemArray = [];
            var formMdl = oView.getModel("formMdl");
            formMdl.setProperty("/FormDocsSet",itemArray)
            // Display elements dynamically for upload documents
            var innerIndex = 0;
            docData.forEach((element,index) => {
                if(element.EduId == selKeyNum){
                    itemArray.push({});
                    formMdl.setProperty("/FormDocsSet/"+ innerIndex +"/EduId",selKeyNum);
                    formMdl.setProperty("/FormDocsSet/"+ innerIndex +"/TypeId",element.TypeId);
                    formMdl.setProperty("/FormDocsSet/"+ innerIndex +"/Name",element.Name);
                    var oLabel = new sap.m.Label({text:element.Name});
                    var oFileUploader = new sap.ui.unified.FileUploader(
                        {
                            id:"fUploader_" + index,
                            name:element.TypeId,
                            uploadUrl: "/sap/opu/odata/sap/ZESS039_ZHASURPAQ_SRV/FormDocsSet",                            
                            change:that.onChangeFile.bind(that)
                        }
                    );
                    this.fileUploadArray.push(oFileUploader);                    
                    docUplodList.addContent(oLabel);                    
                    docUplodList.addContent(oFileUploader); 
                    if(element.AmountVisible ){
                        var oPathAmt = "formMdl>/FormDocsSet/" + innerIndex + "/Amount";
                        placeholderText = "Amount" ;
                        var oInputAmt = new sap.m.Input({
                            id:"inpAmt_" + index,
                            value:{
                                path:oPathAmt
                            },
                            placeholder: placeholderText,
                            change:that.onChangeAmt.bind(that)
                        });
                        placeholderText = "Currency" ;
                        var oPathCurr = "formMdl>/FormDocsSet/" + innerIndex + "/Waers";
                        var oInputCurr = new sap.m.Input({
                            id:"inpCurr_" + index,
                            value:{
                                path:oPathCurr
                            },
                            
                            placeholder: placeholderText,
                            change:that.onChangeAmt.bind(that)
                        });
                                
                        docUplodList.addContent(oInputAmt);
                        docUplodList.addContent(oInputCurr);
                    }    
                    if( element.PointsVisible ){
                        var oPath = "formMdl>/FormDocsSet/" + innerIndex + "/Points";
                        if (element.ZzmaxCheck) {
                            var placeholderText = "Points between"+element.Zzmin+"-"+element.Zzmax ;                            
                        } else {
                            var placeholderText = "Points greater than"+element.Zzmin ;                            
                        }
                        var oInput = new sap.m.Input({
                            id:"inp_" + index,
                            value:{
                                path:oPath
                            },
                            
                            placeholder: placeholderText,
                            tooltip:placeholderText,
                            change:that.onChangeInput.bind(that)
                        });
                                
                        docUplodList.addContent(oInput);
                    }                  
                    innerIndex = innerIndex + 1;
                }
            });
            var oInstrLabel = new sap.m.Label({text:this._oBundle.getText("instructionsFile")});
            var oLink = new sap.m.Link(
                {
                    text:this._oBundle.getText("instructions"),
                    press: this.handleFilePress.bind(this)
                }   
            );
            
            docUplodList.addContent(oInstrLabel);
            docUplodList.addContent(oLink); 
        },
        handleStartDateChange: function(oEvt){
            
            var oView = this.getView();
            var oStartDate = oEvt.getSource().getDateValue();
            var oEndDatePicker = oView.byId("inpEndDate");
            var oEndDate = oEndDatePicker.getDateValue();
            oEndDatePicker.setMinDate(oStartDate);
            if( oEndDate && oEndDate < oStartDate)
            {
                oEvt.getSource().setValueState("Error");
                oEvt.getSource().setValueStateText(this._oBundle.getText("StartDateGreater"));
            }
            else{
                oEvt.getSource().setValueState("None");
                if(oEndDate){
                    this._calculateYearDifference(oStartDate,oEndDate);
                }
                
            }
        },
        handleEndDateChange: function(oEvt){
            
            var oView = this.getView();
            var oEndDate = oEvt.getSource().getDateValue();
            var oStartDatePicker = oView.byId("inpStartDate");
            var oStartDate = oStartDatePicker.getDateValue();
            oStartDatePicker.setMaxDate(oEndDate);
            if( oStartDate && oEndDate < oStartDate)
            {
                oEvt.getSource().setValueState("Error");
                oEvt.getSource().setValueStateText(this._oBundle.getText("StartDateGreater"));
            }
            else{
                oEvt.getSource().setValueState("None");
                if(oStartDate){
                    this._calculateYearDifference(oStartDate,oEndDate);
                }
            }
        },
        checkifOptional:function(element){
            if(element.getName() == "10" || element.getName() == "20"){ 
                if(this.isOtherFileMandatory){
                    return false;
                }               
                this.isOtherFileMandatory = true;
                return true;
            }
            return false;
        },
        validateDocs: function(){
            var isErr = false;
            var oView = this.getView();
            var index = 0;
            var sId = 0;
            var oFileArray = this.fileUploadArray;
            this.isOtherFileMandatory = false;
            oFileArray.forEach((element) => {                   
                sId = element.getId();
                const parts =  sId.split("_");
                index = parts[1];               
                var oAmt = sap.ui.getCore().byId("inpAmt_"+index);
                var oCurr = sap.ui.getCore().byId("inpCurr_"+index);
                var oPoints = sap.ui.getCore().byId("inp_"+index);
                var isPointsOptional = false;

                if(!element.getValue()){
                    if(this.checkifOptional(element) == false){
                        element.setValueState("Error");
                        isErr = true;
                    }
                    else{
                        isPointsOptional = true;
                    }
                }
                if(oAmt && oAmt.getValue().length == 0 ){
                    oAmt.setValueState("Error");
                    isErr = true;
                }
                if(oCurr && oCurr.getValue().length == 0 ){
                    oCurr.setValueState("Error");
                    isErr = true;
                }
                if(oPoints && oPoints.getValue().length == 0 ){
                    if(isPointsOptional == false){
                        oPoints.setValueState("Error");
                        isErr = true;
                    }
                    
                }
            });
            return isErr;
        },
		onValidate: function() {
            var isError = false;
            var oView = this.getView();
            if (oView.byId("childListId").getSelectedKey().length == 0) {
                oView.byId("childListId").setValueState("Error");
                isError = true;
            }
            if (oView.byId("eduTypeID").getSelectedKey().length == 0) {
                oView.byId("eduTypeID").setValueState("Error");
                isError = true;
            }
            if (oView.byId("idInpUni").getValue().length == 0) {
                oView.byId("idInpUni").setValueState("Error");
                isError = true;
            }
            if (oView.byId("idInpUniCntry").getValue().length == 0) {
                oView.byId("idInpUniCntry").setValueState("Error");
                isError = true;
            }
            if (oView.byId("idInpSpclty").getValue().length == 0) {
                oView.byId("idInpSpclty").setValueState("Error");
                isError = true;
            }
            if (oView.byId("idInpQualfication").getValue().length == 0) {
                oView.byId("idInpQualfication").setValueState("Error");
                isError = true;
            }
            if (oView.byId("inpStartDate").getValue().length == 0) {
                oView.byId("inpStartDate").setValueState("Error");
                isError = true;
            }
            if (oView.byId("inpEndDate").getValue().length == 0) {
                oView.byId("inpEndDate").setValueState("Error");                
                isError = true;
            }
            if (this._isErr.length) {
                isError = true;
            }
            if(isError == false){
                isError = this.validateDocs();
            }
            return(isError);
        },
        collectUploadItems: function(){
            var itemArray = [];
            var oMdl = this.getView().getModel("formMdl");      
            this.fileUploadArray.forEach((oFileUploaderObj,index) => {
                itemArray.push({});
                var filePath =  oFileUploaderObj.getValue() ; 
                itemArray[index].FileName = filePath;//oFileUploaderObj.getName();                
                itemArray[index].FileType = filePath.split('.').pop().toLowerCase();
                itemArray[index].Id = oMdl.getProperty("/FormDocsSet/"+index+"/Id");
                itemArray[index].Points = oMdl.getProperty("/FormDocsSet/"+index+"/Points");
                if (itemArray[index].Points) {
                    itemArray[index].Points = Number(itemArray[index].Points).toFixed(2);
                }
                itemArray[index].EduId = oMdl.getProperty("/FormDocsSet/"+index+"/EduId");
                if (itemArray[index].EduId) {
                    itemArray[index].EduId = itemArray[index].EduId.toString();
                }
                itemArray[index].TypeId = oMdl.getProperty("/FormDocsSet/"+index+"/TypeId");
                if (itemArray[index].TypeId) {
                    itemArray[index].TypeId = itemArray[index].TypeId.toString();
                }
                itemArray[index].Amount = oMdl.getProperty("/FormDocsSet/"+index+"/Amount");
                if (itemArray[index].Amount) {
                    itemArray[index].Amount = Number(itemArray[index].Amount).toFixed(3);
                }
                itemArray[index].Waers = oMdl.getProperty("/FormDocsSet/"+index+"/Waers");
                itemArray[index].Name = oMdl.getProperty("/FormDocsSet/"+index+"/Name");
                if (itemArray[index].Name) {
                    itemArray[index].Name = itemArray[index].Name.toString();
                }

            });
            oMdl.setProperty("/FormDocsSet",itemArray);
        }, 
        onUploadAllFile: function(docId){
            var id = docId;            
            var selKeyNum = this.getView().byId("eduTypeID").getSelectedKey();

            this.fileUploadArray.forEach(oFileUploaderObj => {
                oFileUploaderObj.removeAllHeaderParameters();
                // Header Token
                var oCustomerHeaderToken = new sap.ui.unified.FileUploaderParameter({
                    name: "x-csrf-token",
                    value: this.getView().getModel().getSecurityToken()
                });

                oFileUploaderObj.addHeaderParameter(oCustomerHeaderToken);
                oFileUploaderObj.setSendXHR(true);

                var slugValue = id+ "|" + oFileUploaderObj.getValue() + "|" + oFileUploaderObj.getName(); 
                slugValue = encodeURIComponent(slugValue);
                var oCustomerHeaderSlug = new sap.ui.unified.FileUploaderParameter({
                    name: "slug",
                    value: slugValue
                });                        
                oFileUploaderObj.addHeaderParameter(oCustomerHeaderSlug);
                oFileUploaderObj.upload();
            });

        },
        onSubmitPress: function(){
            this.collectUploadItems();
            var isErr = this.onValidate();
            if(isErr){
                sap.m.MessageToast.show(this._oBundle.getText("correctErrors"));
                return;
            }
            var formData = this.getView().getModel("formMdl").getData();
			var that = this;
			that.oBusy.open();

            
			this.getView().getModel().create("/FormSet", formData, {
				success: function(oData) {
                    debugger;
                    that.oBusy.close();
                    that.onUploadAllFile(oData.Id);
                    sap.m.MessageBox.show(that._oBundle.getText("submitSuccess", oData.Id), {
                        icon: sap.m.MessageBox.Icon.SUCCESS,
                        title: "Success",
                        actions: [sap.m.MessageBox.Action.OK],
                        onClose: function(oAction) {
                            if (sap.m.MessageBox.Action.OK === oAction) {
                                that.oBusy.close();
                                var oCrossAppNavigator = sap.ushell.Container.getService("CrossApplicationNavigation");
                                oCrossAppNavigator.toExternal({
                                    target: {
                                        shellHash: "#Shell-home"
                                    }
                                });
                            }
                        }
                    });
					// everything is OK 
				},
				error: function(oErr) {
					that.oBusy.close();
                    that.makeErrMsg(oErr);
				},
				async: true, // execute async request to not stuck the main thread
				urlParameters: {} // send URL parameters if required 
			});
        },
        handleUploadComplete: function(oEvent) {
			var sResponse = oEvent.getParameter("response");
			if (sResponse) {
				var sMsg = "";
				var m = /^\[(\d\d\d)\]:(.*)$/.exec(sResponse);
				if (m[1] == "200") {
					sMsg = "Return Code: " + m[1] + "\n" + m[2] + "(Upload Success)";
					oEvent.getSource().setValue("");
				} else {
					sMsg = "Return Code: " + m[1] + "\n" + m[2] + "(Upload Error)";
				}

				sap.m.MessageToast.show(sMsg);
			}
		},
        makeErrMsg:function(oErr){

            var errText = JSON.parse(oErr.responseText).error.message.value;            
            this.errorMsg.push({"type":"Error","title":errText});
            this.oBusy.close();
            this.displayErrMsg();
        },
		displayErrMsg: function(oEvt){
			var that = this;
				var oMessageTemplate = new MessageItem({
				type: '{type}',
				title: '{title}',
				description: '{description}',
				subtitle: '{subtitle}'
			});
			

			var oModel = new JSONModel();

			oModel.setData(this.errorMsg);

			this.oMessageView = new MessageView({
				showDetailsPageHeader: false,
				
				items: {
					path: "/",
					template: oMessageTemplate
				}
			});




			this.oMessageView.setModel(oModel);
			this.oDialog = new Dialog({
				resizable: true,
				content: this.oMessageView,
				state: 'Error',
				beginButton: new Button({
					press: function () {
						this.getParent().close();
						that.errorMsg = [];
					},
					text: this._oBundle.getText("Close")
				}),
				customHeader: new Bar({
					contentMiddle: [
						new Title({
							text: this._oBundle.getText("Error")
						})
					]
				}),
				contentHeight: "30%",
				contentWidth: "30%",
				verticalScrolling: false
			});
			
			this.oDialog.open();
		},
        _calculateYearDifference:function(oStartDate,oEndDate){
            var diffInTime = oEndDate.getTime() - oStartDate.getTime();
            var diffInYears = diffInTime/(1000 * 3600 * 24 * 365.25);
            this.getView().byId("txtDur").setValue(Math.round(diffInYears)+" years");
        },
        
        handleFilePress: function(){
            var sPath = this.getView().getModel().sServiceUrl + "/QuestionnaireSet('123')/$value";
            sap.m.URLHelper.redirect(sPath,true);
        }
    });
});
